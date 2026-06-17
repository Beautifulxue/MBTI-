"""Agent：一个具备 MBTI 性格、记忆和 LLM 决策能力的小镇居民。

V1 采用简化版决策：
- decide() 让 LLM 输出一个 JSON 动作：{type, target?, content?, destination?}
  type ∈ {"move", "speak", "do"}。
- speak() 在被触发对话时，结合性格和记忆生成一句符合人设的话。
- 记忆为 FIFO 的近期事件列表，截断到 config.MEMORY_LIMIT。
"""
from __future__ import annotations

import logging
from typing import TYPE_CHECKING, Any

import config
import llm_client
from mbti_profiles import get_profile, AGENT_NAMES, ALL_TYPES

if TYPE_CHECKING:
    from town import Town

logger = logging.getLogger("mbti_town.agent")


class Agent:
    def __init__(self, agent_id: int, mbti: str, location: str):
        self.id = agent_id
        self.mbti = mbti
        self.name = AGENT_NAMES.get(mbti, f"居民{agent_id}")
        self.profile = get_profile(mbti)
        self.location = location
        self.status = f"刚来到{location}"  # 当前活动状态描述
        # 记忆：[{time, kind, content}]，kind ∈ {"saw", "said", "heard", "did"}
        self.memory: list[dict[str, Any]] = []
        # 关系：单向好感度 {对方agent_id: 分数}，范围 [-100, 100]
        self.relationships: dict[int, int] = {}

    # ---------- 关系 ----------
    def relationship(self, other_id: int) -> int:
        """读取对某人的好感度（未交互过则为初值 0）。"""
        return self.relationships.get(other_id, config.REL_INIT)

    def change_relationship(self, other_id: int, delta: int) -> int:
        """累加好感度并夹紧到 [REL_MIN, REL_MAX]，返回新值。"""
        new = max(config.REL_MIN, min(config.REL_MAX, self.relationship(other_id) + delta))
        self.relationships[other_id] = new
        return new

    @staticmethod
    def _rel_word(score: int) -> str:
        """把分数转成自然语言描述。"""
        if score >= 60:
            return f"非常喜欢(+{score})"
        if score >= config.REL_FRIEND:
            return f"有好感(+{score})"
        if score > 0:
            return f"略有好感(+{score})"
        if score <= -50:
            return f"非常反感({score})"
        if score <= config.REL_DISLIKE:
            return f"反感({score})"
        return f"略有不快({score})"

    def _relationship_summary(self, town: "Town") -> str:
        """把非零关系拼成文本，供决策/对话提示词使用（最多 REL_SUMMARY_MAX 条）。"""
        nonzero = [(oid, s) for oid, s in self.relationships.items() if s != 0]
        if not nonzero:
            return "（你和镇上的人还没建立起明显的好恶）"
        nonzero.sort(key=lambda x: abs(x[1]), reverse=True)
        top = nonzero[:config.REL_SUMMARY_MAX]
        parts = []
        for oid, score in top:
            other = town.find_agent_by_id(oid)
            if other is None:
                continue
            parts.append(f"你对{other.name}({other.mbti}){self._rel_word(score)}")
        return "、".join(parts) if parts else "（你和镇上的人还没建立起明显的好恶）"

    def relationships_sorted(self, town: "Town") -> list[dict]:
        """按好感度降序输出关系列表，供前端展示。"""
        items = []
        for oid, score in self.relationships.items():
            other = town.find_agent_by_id(oid)
            if other is None:
                continue
            items.append({"id": oid, "name": other.name, "mbti": other.mbti, "score": score})
        items.sort(key=lambda x: x["score"], reverse=True)
        return items

    # ---------- 记忆 ----------
    def remember(self, kind: str, content: str, time: int) -> None:
        self.memory.append({"time": time, "kind": kind, "content": content})
        if len(self.memory) > config.MEMORY_LIMIT:
            self.memory = self.memory[-config.MEMORY_LIMIT:]

    def memory_summary(self, n: int = 6) -> str:
        """取最近 n 条记忆拼成文本，作为决策/对话的上下文。"""
        if not self.memory:
            return "（还没有任何记忆）"
        recent = self.memory[-n:]
        lines = []
        for m in recent:
            tag = {"saw": "看到", "said": "自己说过", "heard": "听到", "did": "做过"}.get(m["kind"], "经历")
            lines.append(f"[t={m['time']}] {tag}：{m['content']}")
        return "\n".join(lines)

    # ---------- 决策 ----------
    def _system_prompt(self, town: "Town") -> str:
        p = self.profile
        return (
            "你正在扮演一个小镇里的居民，请始终保持第一人称扮演角色，不要跳出角色。\n"
            f"姓名：{self.name}\n"
            f"MBTI 类型：{self.mbti}（{p['label']}）\n"
            f"性格倾向：{p['traits']}\n"
            f"说话风格：{p['speaking_style']}\n"
            f"偏好地点：{', '.join(p['preferred_locations'])}\n\n"
            "你的近期记忆：\n" + self.memory_summary() + "\n\n"
            "你的人际关系：\n" + self._relationship_summary(town)
        )

    def decide(self, town: "Town", time: int) -> dict:
        """让 LLM 决定本 tick 的动作，返回结构化动作 dict。"""
        nearby = town.agents_at(self.location, exclude=self.id)
        if nearby:
            nearby_desc = "，".join(
                f"{a.name}({a.mbti},你{self.relationship(a.id):+d})" for a in nearby
            )
        else:
            nearby_desc = "没有其他人"
        loc_names = {l["id"]: l["name"] for l in town.locations}
        valid_locs = "、".join(f"{l['id']}({l['name']})" for l in town.locations)

        user = (
            f"当前时间步：t={time}。你现在在「{loc_names.get(self.location, self.location)}」，"
            f"正在：{self.status}。附近的人：{nearby_desc}。\n"
            f"可选地点有：{valid_locs}。\n\n"
            "请决定你这一步要做什么，只输出一个 JSON 对象，不要有多余文字。格式如下：\n"
            '- 去别处：{"type":"move","destination":"<地点id>","status":"<去做什么>"}\n'
            '- 对某人说话：{"type":"speak","target":"<对方姓名>","content":"<你说的话>"}\n'
            '- 自己做点什么：{"type":"do","status":"<你在做什么>"}\n'
            "请结合你的 MBTI 性格和你对周围人的好恶做出自然、有个性的选择。"
        )
        action = llm_client.chat_json(self._system_prompt(town), user)
        action.setdefault("type", "do")
        return action

    # ---------- 对话 ----------
    def speak_to(self, town: "Town", target: "Agent", time: int) -> str:
        """当被某人搭话、或主动找人说话时，生成一句回复/开场白。"""
        score = self.relationship(target.id)
        user = (
            f"你刚才在「{self.location}」遇到了 {target.name}({target.mbti})。"
            f"对方是「{target.profile['label']}」，性格是：{target.profile['traits']}。\n"
            f"你对{target.name}的好感度是 {score:+d}/100（{self._rel_word(score)}）——"
            "请据此调整语气：对有好感的人更热情主动，对反感的人冷淡或回避。\n"
            f"你当前正在：{self.status}。\n"
            "请以你的性格和说话风格，对对方说一句话（只输出这一句话本身，不要引号和旁白）。"
        )
        line = llm_client.chat(self._system_prompt(town), user)
        return line or f"（{self.name} 沉默了一下）"

    # ---------- 关系评分 ----------
    def evaluate_interaction(self, target: "Agent", content: str) -> int:
        """说话后，让 LLM 从本 agent 视角判断这句话对 target 的好感度变化（夹紧到 [-DELTA_MAX, DELTA_MAX]）。"""
        system = (
            f"你是{self.name}({self.mbti})，性格：{self.profile['traits']}。"
            f"你当前的对话风格：{self.profile['speaking_style']}。"
        )
        user = (
            f"你刚刚对 {target.name}({target.mbti}) 说了这句话：\n「{content}」\n"
            f"请完全站在{self.name}的立场判断：说完这句话后，你对{target.name}的好感度变化了多少？\n"
            f"范围 -{config.REL_DELTA_MAX} 到 +{config.REL_DELTA_MAX}（正数=更喜欢对方，负数=更反感，0=几乎无变化）。\n"
            "只输出一个 JSON 对象，形如：{\"delta\": 2}"
        )
        data = llm_client.chat_json(system, user)
        try:
            delta = int(data.get("delta", 0))
        except (TypeError, ValueError):
            delta = 0
        return max(-config.REL_DELTA_MAX, min(config.REL_DELTA_MAX, delta))

    # ---------- 状态序列化（给前端） ----------
    def to_dict(self, town: "Town") -> dict:
        return {
            "id": self.id,
            "name": self.name,
            "mbti": self.mbti,
            "label": self.profile["label"],
            "location": self.location,
            "status": self.status,
            "speaking_style": self.profile["speaking_style"],
            "traits": self.profile["traits"],
            "memory": list(self.memory),
            "relationships": self.relationships_sorted(town),
        }


def build_all_agents(town_locations: list[dict]) -> list[Agent]:
    """为 16 种 MBTI 各创建一个 agent，初始随机散布在偏好地点之一。"""
    import random
    loc_ids = [l["id"] for l in town_locations]
    agents = []
    for i, mbti in enumerate(ALL_TYPES):
        preferred = get_profile(mbti)["preferred_locations"]
        pool = [l for l in preferred if l in loc_ids] or loc_ids
        loc = random.choice(pool)
        agents.append(Agent(i, mbti, loc))
    return agents
