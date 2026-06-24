"""Town：小镇世界 —— 地点、时间步调度、事件日志。

每个 tick：
1. 遍历所有 agent，调用 agent.decide() 得到一个动作。
2. 执行动作（move/speak/do），并写入相应记忆和全局事件日志。
3. 时间步 +1。

事件日志用于前端展示对话气泡和行动流。

地图坐标系（与 ai-town 一致）：
  - 64 列 × 48 行 tile，每 tile 32px
  - 地图尺寸 2048 × 1536 px
  - (x, y) 是像素中心点，由 grid.cell_to_xy(c, r) 算出
"""
from __future__ import annotations

import logging
import threading
import time
from collections import deque
from typing import Optional

import config
import grid
from agent import Agent, build_all_agents

logger = logging.getLogger("mbti_town.town")


def _loc(cid: str, name: str, emoji: str, c: int, r: int) -> dict:
    """把 (c, r) 转成 LOCATIONS 项。c/r 不可走时吸附到最近可走格。"""
    if not grid.is_walkable(c, r):
        adj = grid._nearest_walkable(c, r, 8)
        if adj:
            c, r = adj
    x, y = grid.cell_to_xy(c, r)
    return {"id": cid, "name": name, "emoji": emoji, "x": int(x), "y": int(y)}


# 6 个地点，全部选在 ai-town 地图的可走开阔区（grid.py 验过）
LOCATIONS: list[dict] = [
    _loc("cafe",    "咖啡馆",   "☕",  8, 16),  # 西侧空地
    _loc("library", "图书馆",   "📚", 50,  8),  # 东北角
    _loc("plaza",   "中央广场", "🏛️", 31, 24),  # 中心偏左
    _loc("park",    "公园",     "🌳", 10, 37),  # 西南
    _loc("gym",     "健身房",   "🏃", 47, 30),  # 东南
    _loc("home",    "家",       "🏠", 32, 44),  # 南侧中
]
LOC_BY_ID = {l["id"]: l for l in LOCATIONS}


class Town:
    def __init__(self):
        self.locations = LOCATIONS
        self.agents: list[Agent] = build_all_agents(self.locations)
        self.time = 0
        # V2：tick 真实 server 时间戳（time.time()），前端用它初始化时间插值器
        self.last_step_ts: float = time.time()
        self.events: deque[dict] = deque(maxlen=config.EVENT_LOG_LIMIT)
        self._lock = threading.Lock()
        self._log_event("system", None, "小镇迎来了新的一天，16 位居民开始活动。")

    # ---------- 工具 ----------
    def agents_at(self, location: str, exclude: Optional[int] = None) -> list[Agent]:
        return [a for a in self.agents if a.location == location and a.id != exclude]

    def find_agent_by_name(self, name: str) -> Optional[Agent]:
        for a in self.agents:
            if a.name == name:
                return a
        return None

    def find_agent_by_id(self, agent_id: int) -> Optional[Agent]:
        for a in self.agents:
            if a.id == agent_id:
                return a
        return None

    def _log_event(self, kind: str, agent: Optional[Agent], content: str,
                   extra: Optional[dict] = None) -> None:
        ev = {
            "time": self.time,
            "kind": kind,  # system / move / speak / do
            "agent": agent.name if agent else None,
            "mbti": agent.mbti if agent else None,
            "location": agent.location if agent else None,
            "content": content,
        }
        if extra:
            ev.update(extra)
        self.events.append(ev)

    # ---------- 单个动作执行 ----------
    def _execute(self, agent: Agent, action: dict) -> None:
        atype = action.get("type", "do")

        if atype == "move":
            dest = action.get("destination")
            if dest in LOC_BY_ID and dest != agent.location:
                old = LOC_BY_ID[agent.location]["name"]
                agent.location = dest
                agent.status = action.get("status", f"来到{LOC_BY_ID[dest]['name']}")
                agent.remember("did", f"从{old}去了{LOC_BY_ID[dest]['name']}：{agent.status}", self.time)
                self._log_event("move", agent, f"从「{old}」去了「{LOC_BY_ID[dest]['name']}」")
                # V2：起一段带时间戳的路径，前端用它做时间插值
                # tick 刚开始的时间 = last_step_ts（也就是这个 tick 推进的真实瞬间）
                agent.start_path(dest, self.last_step_ts)
                return
            # 目标非法，降级为 do
            atype = "do"

        if atype == "speak":
            target_name = action.get("target", "")
            target = self.find_agent_by_name(target_name)
            content = (action.get("content") or "").strip()
            # 如果对方不在同一地点或不存在，降级为自言自语式的 do
            if target is None or target.location != agent.location or not content:
                atype = "do"
            else:
                agent.remember("said", f"对{target.name}说：{content}", self.time)
                target.remember("heard", f"{agent.name}对你说：{content}", self.time)
                # 说话者对听者的好感度变化（LLM 评分）
                delta = agent.evaluate_interaction(target, content)
                if delta != 0:
                    agent.change_relationship(target.id, delta)
                self._log_event("speak", agent, content,
                                extra={"to": target.name, "to_mbti": target.mbti, "rel_delta": delta})
                return

        # do：自己做事
        status = (action.get("status") or "在发呆").strip()
        agent.status = status
        agent.remember("did", status, self.time)
        self._log_event("do", agent, status)

    # ---------- 一个时间步 ----------
    def tick(self) -> None:
        """推进一个 tick：所有 agent 决策并执行。"""
        with self._lock:
            # 记录本 tick 开始的真实 server 时间（V2，供前端时间插值器）
            self.last_step_ts = time.time()
            # 先收集所有决策（避免决策时互相看到对方本 tick 的变动）
            decisions = []
            for agent in self.agents:
                try:
                    action = agent.decide(self, self.time)
                except Exception as e:  # noqa: BLE001
                    logger.warning("agent %s 决策失败: %s", agent.name, e)
                    action = {"type": "do", "status": "陷入了沉思"}
                decisions.append((agent, action))
            # 再依次执行
            for agent, action in decisions:
                try:
                    self._execute(agent, action)
                except Exception as e:  # noqa: BLE001
                    logger.warning("agent %s 执行失败: %s", agent.name, e)
            self.time += 1

    # ---------- 序列化 ----------
    def snapshot(self) -> dict:
        with self._lock:
            return {
                "time": self.time,
                # V2：服务端真实时间戳，前端 HistoricalTimeManager 用它建区间
                "server_time": time.time(),
                "last_step_ts": self.last_step_ts,
                "locations": self.locations,
                "agents": [a.to_dict(self) for a in self.agents],
            }

    def recent_events(self, n: int = 30) -> list[dict]:
        with self._lock:
            return list(self.events)[-n:]


# 全局单例（供 server.py 使用）
_town: Optional[Town] = None


def get_town() -> Town:
    global _town
    if _town is None:
        _town = Town()
    return _town
