"""栅格地图 + A* 寻路（Python 版）。

地图数据来自 a16z-infra/ai-town 的 `data/gentle.js`（gentle.png 美术 + objmap 碰撞层）。
我们把 objmap 转成一个紧凑的 64x48 位图（b64 编码，内嵌在下面）作为可走性掩码。

坐标系（与 ai-town 一致）：
  - 64 列 × 48 行
  - 每 tile 32 像素
  - 地图尺寸：2048 × 1536 px
  - 没有 (ox, oy) 偏移：tile (c, r) 中心 = (c*32 + 16, r*32 + 16)
  - 不可走 = objectTiles 任一层非 -1（建筑/墙/水等）
"""
from __future__ import annotations

import base64
from heapq import heappush, heappop
from typing import Iterable

# ---- 栅格元信息 ----
GRID = {
    "cols": 64,
    "rows": 48,
    "cell": 32,
    "ox": 0,    # 与 ai-town 一致，无偏移
    "oy": 0,
}

CELL_WALL = 0   # 与旧 API 兼容：0 = 不可走
CELL_ROAD = 1
CELL_ROOM = 2
CELL_DOOR = 3

# 64x48 = 3072 bits = 384 bytes
_COLLISION_B64 = (
    "//+fA/j//x///58D+P//H///nwP4//8f//+fA/gA4B8HAIA/+ADoHwcA8D/4QOYfBwDwPwBA4B8HQPA//gTgH8cu8D/+cOAfxw7wP/5w4B/H4PA//gDoH8fg8D/+COAfBwFwGP4I5x8HAAAA/gjnHwcAwA8AAPAHBwDADwAA8AcHAPg/wADwB38A+D/AAAAAfwD4P8AAAAD/APgDAAAAAH8A+AMAAMAAAAD4A2AAwAD/AIADYADAAP8AsAdgAMAA/wCzB2AAABD/gAcHAAAAAA+ABwcAgAMQzwADBweAAwPPABCXD4ADAwAAEIYPgAMAAAAAvg8AAAD4DAA+BwAAAIgMAD4HAAAAiAAAfgAAAACYAwD8PwAPgBACAPw/Pn/gMOME/D8+f+A+8A38Pz4P4GbwCfw/Pg/gQPAJ/D8+D+BA4Aj8Hz4P4EDgCAAAPg/gQAwIAAAAAOBwPAwAAAAA4A/8DwAAAPD/D/AHDBgA8P8f8IM/fwDw/wAAgD9/APD/"
)


def _decode_collision_mask() -> bytes:
    """把 b64 解成 384 字节的位图。位序：bit0 = 第一个 tile (c=0,r=0)。"""
    raw = base64.b64decode(_COLLISION_B64)
    expected = (GRID["cols"] * GRID["rows"] + 7) // 8
    if len(raw) != expected:
        raise RuntimeError(f"collision mask size mismatch: {len(raw)} vs expected {expected}")
    return raw


_MASK = _decode_collision_mask()


def is_walkable(c: int, r: int) -> bool:
    """某 tile 是否可走。与 ai-town movement.ts:blocked() 一致。"""
    if c < 0 or r < 0 or c >= GRID["cols"] or r >= GRID["rows"]:
        return False
    # 位序：先按列(c)递增，每列内按行(r)递增
    i = c * GRID["rows"] + r
    return not bool(_MASK[i // 8] & (1 << (i % 8)))


# ---- 旧 API 兼容：返回 0/1/2/3 的小写网格表示，前端如需可以照样画 ----
def grid_matrix() -> list[list[int]]:
    """返回 cols×rows 的 0/1 矩阵。1 = 可走，0 = 不可走。供旧前端/调试。"""
    return [[1 if is_walkable(c, r) else 0 for r in range(GRID["rows"])] for c in range(GRID["cols"])]


# ---- 像素 ↔ tile ----
def cell_to_xy(c, r=None):
    """tile 中心点像素坐标。c 可以是 (c, r) 元组。"""
    if r is None and isinstance(c, tuple):
        c, r = c
    return (c * GRID["cell"] + GRID["cell"] / 2,
            r * GRID["cell"] + GRID["cell"] / 2)


def xy_to_cell(x: float, y: float) -> tuple[int, int]:
    return (int((x - GRID["ox"]) // GRID["cell"]),
            int((y - GRID["oy"]) // GRID["cell"]))


# ---- A* 寻路 ----
# 4 邻接；h 距离用曼哈顿
def _neighbors(c: int, r: int) -> Iterable[tuple[int, int]]:
    for dc, dr in ((-1, 0), (1, 0), (0, -1), (0, 1)):
        nc, nr = c + dc, r + dr
        if 0 <= nc < GRID["cols"] and 0 <= nr < GRID["rows"] and is_walkable(nc, nr):
            yield nc, nr


def find_path(start: tuple[int, int], goal: tuple[int, int]) -> list[tuple[int, int]]:
    """A*，返回 [[c, r], ...] 起点 → 终点。无路返回空。"""
    if start == goal:
        return [list(start)]
    if not is_walkable(*goal):
        # 把目标吸附到最近可走格
        goal = _nearest_walkable(*goal) or goal
    if not is_walkable(*start):
        start = _nearest_walkable(*start) or start

    sc, sr = start
    gc, gr = goal
    open_heap: list = []
    heappush(open_heap, (0 + abs(sc - gc) + abs(sr - gr), 0, (sc, sr)))
    came_from: dict[tuple[int, int], tuple[int, int]] = {}
    g_score: dict[tuple[int, int], int] = {(sc, sr): 0}

    while open_heap:
        _, _, cur = heappop(open_heap)
        if cur == (gc, gr):
            # 重建
            path = [cur]
            while cur in came_from:
                cur = came_from[cur]
                path.append(cur)
            path.reverse()
            return [list(p) for p in path]
        for nb in _neighbors(*cur):
            tentative = g_score[cur] + 1
            if tentative < g_score.get(nb, 1 << 30):
                came_from[nb] = cur
                g_score[nb] = tentative
                f = tentative + abs(nb[0] - gc) + abs(nb[1] - gr)
                heappush(open_heap, (f, tentative, nb))
    return []


def _nearest_walkable(c: int, r: int, max_radius: int = 8) -> tuple[int, int] | None:
    """BFS 找 (c, r) 半径内最近的可走格。"""
    if is_walkable(c, r):
        return (c, r)
    visited = {(c, r)}
    frontier = [(c, r)]
    for _ in range(max_radius):
        nxt = []
        for x, y in frontier:
            for dx, dy in ((-1, 0), (1, 0), (0, -1), (0, 1)):
                nx, ny = x + dx, y + dy
                if 0 <= nx < GRID["cols"] and 0 <= ny < GRID["rows"] and (nx, ny) not in visited:
                    visited.add((nx, ny))
                    if is_walkable(nx, ny):
                        return (nx, ny)
                    nxt.append((nx, ny))
        frontier = nxt
    return None


# ---- 兼容旧 API（agent.py 还在用） ----
# ai-town 没有显式"地点"——角色在地图上自由移动。我们给 MBTI 16 人定义 6 个
# 区域型地点（取自原 town.py 概念），坐标在新 64x48 体系下挑开阔区。
# 见 town.py LOCATIONS。

# 兼容老字段名（避免 town.py 报错；这里留空，由 town.py 决定）
ROOMS_DEF: dict[str, dict] = {}
PLAZA_CENTER = (32, 24)   # 64x48 地图中心

# --- 旧 API shim（agent.py 引用）---
# 旧 API: 36px cell, (40, 30) 偏移的"屏幕坐标"——新体系下 32px cell, (0, 0) 偏移
def grid_to_screen(c: int, r: int) -> tuple[float, float]:
    """旧 agent.py 调用：把 (c, r) 转成屏幕像素坐标。新体系下与 cell_to_xy 等价。"""
    return cell_to_xy(c, r)


# 旧 API: path_for(from_loc, to_loc) -> [[c, r], ...]
# 用 town.LOCATIONS 的中心作为端点寻路
def _loc_center_cell(loc_id: str) -> tuple[int, int] | None:
    """取 town.LOCATIONS 中某 id 的 (c, r)。延迟导入避免循环。"""
    try:
        from town import LOC_BY_ID
        loc = LOC_BY_ID.get(loc_id)
        if not loc:
            return None
        x, y = loc["x"], loc["y"]
        return (int(x // GRID["cell"]), int(y // GRID["cell"]))
    except Exception:
        return None


def path_for(from_loc: str, to_loc: str) -> list[list[int]]:
    """从 from_loc 走到 to_loc 的 A* 路径 [[c, r], ...]。如果端点不是合法可走格则吸附。"""
    s = _loc_center_cell(from_loc)
    g = _loc_center_cell(to_loc)
    if s is None or g is None:
        return []
    p = find_path(s, g)
    return [list(pt) for pt in p]


# --- 旧 API shim：ROOM_CENTERS ---
# 给一个"地点 id -> (c, r)"的查询接口（agent.py 用 ROOM_CENTERS[loc]）
ROOM_CENTERS: dict[str, tuple[int, int]] = {}  # 由 town.py 启动时填充


def _populate_room_centers() -> None:
    """从 town.LOCATIONS 同步一份 ROOM_CENTERS。"""
    try:
        from town import LOC_BY_ID
        for lid, loc in LOC_BY_ID.items():
            x, y = loc["x"], loc["y"]
            ROOM_CENTERS[lid] = (int(x // GRID["cell"]), int(y // GRID["cell"]))
    except Exception:
        pass


_populate_room_centers()


# 类型别名（仅为文档/IDE 提示，运行时无影响）
number_t = float  # noqa: F841