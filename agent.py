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
    def _system_prompt(self) -> str:
        p = self.profile
        return (
            "你正在扮演一个小镇里的居民，请始终保持第一人称扮演角色，不要跳出角色。\n"
            f"姓名：{self.name}\n"
            f"MBTI 类型：{self.mbti}（{p['label']}）\n"
            f"性格倾向：{p['traits']}\n"
            f"说话风格：{p['speaking_style']}\n"
            f"偏好地点：{', '.join(p['preferred_locations'])}\n\n"
            "你的近期记忆：\n" + self.memory_summary()
        )

    def decide(self, town: "Town", time: int) -> dict:
        """让 LLM 决定本 tick 的动作，返回结构化动作 dict。"""
        nearby = town.agents_at(self.location, exclude=self.id)
        nearby_desc = (
            "，".join(f"{a.name}({a.mbti})" for a in nearby) if nearby else "没有其他人"
        )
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
            "请结合你的 MBTI 性格做出自然、有个性的选择。"
        )
        action = llm_client.chat_json(self._system_prompt(), user)
        action.setdefault("type", "do")
        return action

    # ---------- 对话 ----------
    def speak_to(self, town: "Town", target: "Agent", time: int) -> str:
        """当被某人搭话、或主动找人说话时，生成一句回复/开场白。"""
        user = (
            f"你刚才在「{self.location}」遇到了 {target.name}({target.mbti})。"
            f"对方是「{target.profile['label']}」，性格是：{target.profile['traits']}。\n"
            f"你当前正在：{self.status}。\n"
            "请以你的性格和说话风格，对对方说一句话（只输出这一句话本身，不要引号和旁白）。"
        )
        line = llm_client.chat(self._system_prompt(), user)
        return line or f"（{self.name} 沉默了一下）"

    # ---------- 状态序列化（给前端） ----------
    def to_dict(self) -> dict:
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
