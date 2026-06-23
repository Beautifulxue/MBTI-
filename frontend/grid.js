/* ============================================================
   栅格地图 + A* 寻路
   QQ 堂式俯视地图用：地图分成 24×14 格子，每格 36 像素。
   格子类型：WALL(0) 不可走 / ROAD(1) 主路 / ROOM(2) 房间内部 / DOOR(3) 门（可走）
   ============================================================ */

const GRID = {
  cols: 24,
  rows: 14,
  cell: 36,
  ox: 40,   // 网格左上角相对 SVG (0,0) 的偏移
  oy: 30,
};

const CELL_WALL = 0;
const CELL_ROAD = 1;
const CELL_ROOM = 2;
const CELL_DOOR = 3;

// ---- 房间矩形定义 ----
// 每个房间：{ col0, row0, col1, row1, doorSide }
// doorSide: 'top' | 'bottom' | 'left' | 'right'，墙朝哪一侧开个门
const ROOMS_DEF = {
  cafe:    { col0: 4,  row0: 1,  col1: 8,  row1: 4,  doorSide: 'bottom' },
  library: { col0: 15, row0: 1,  col1: 19, row1: 4,  doorSide: 'bottom' },
  gym:     { col0: 15, row0: 5,  col1: 19, row1: 9,  doorSide: 'left'   },
  park:    { col0: 4,  row0: 10, col1: 8,  row1: 12, doorSide: 'top'    },
  home:    { col0: 15, row0: 10, col1: 19, row1: 12, doorSide: 'top'    },
};

// plaza 不是 ROOM，是中央空地，agent 静止位置 = ROAD 上的 (12, 7)
const PLAZA_CENTER = [12, 7];

// 每个房间的中心格子（用于 A* 起终点 + 静态位置）
const ROOM_CENTERS = {
  cafe:    [6,  2],
  library: [17, 2],
  gym:     [17, 7],
  park:    [6,  11],
  home:    [17, 11],
  plaza:   PLAZA_CENTER,
};

// ---- 构造栅格 ----
function buildGridMap() {
  const { cols, rows } = GRID;
  const g = [];
  for (let r = 0; r < rows; r++) {
    const row = new Array(cols).fill(CELL_WALL);
    g.push(row);
  }

  // 1. 画中央主路
  //   中央十字：col=12, row=7
  for (let r = 0; r < rows; r++) g[r][12] = CELL_ROAD;
  for (let c = 0; c < cols; c++) g[7][c] = CELL_ROAD;

  // 2. 房间矩形：填 ROOM，墙对应的格子改 DOOR（按 doorSide 留一格）
  for (const id in ROOMS_DEF) {
    const { col0, row0, col1, row1, doorSide } = ROOMS_DEF[id];
    // 房间内
    for (let r = row0; r <= row1; r++) {
      for (let c = col0; c <= col1; c++) {
        g[r][c] = CELL_ROOM;
      }
    }
    // 门：在房间朝主路那面中间留 1 格 DOOR
    const midC = Math.floor((col0 + col1) / 2);
    const midR = Math.floor((row0 + row1) / 2);
    let dc, dr;
    if (doorSide === 'top')    { dc = midC; dr = row0 - 1; }
    else if (doorSide === 'bottom') { dc = midC; dr = row1 + 1; }
    else if (doorSide === 'left')   { dc = col0 - 1; dr = midR; }
    else if (doorSide === 'right')  { dc = col1 + 1; dr = midR; }
    if (dr >= 0 && dr < rows && dc >= 0 && dc < cols) {
      g[dr][dc] = CELL_DOOR;
    }

    // 3. 连接路：从门到最近的主路
    if (doorSide === 'bottom') {
      // 在 col0..col1 之间，把 col=midC 这一列向下铺到 row=6 为 ROAD
      for (let r = row1 + 2; r <= 6; r++) g[r][midC] = CELL_ROAD;
    } else if (doorSide === 'top') {
      for (let r = 8; r <= row0 - 2; r++) g[r][midC] = CELL_ROAD;
    } else if (doorSide === 'left') {
      for (let c = col0 - 2; c >= 9; c--) g[midR][c] = CELL_ROAD;
    } else if (doorSide === 'right') {
      for (let c = col1 + 2; c <= 14; c++) g[midR][c] = CELL_ROAD;
    }
  }

  return g;
}

const GRID_MAP = buildGridMap();

// ---- 坐标转换 ----
function gridToScreen(col, row) {
  return [
    GRID.ox + col * GRID.cell + GRID.cell / 2,
    GRID.oy + row * GRID.cell + GRID.cell / 2,
  ];
}

function screenToGrid(x, y) {
  return [
    Math.floor((x - GRID.ox) / GRID.cell),
    Math.floor((y - GRID.oy) / GRID.cell),
  ];
}

// ---- A* 寻路 ----
function isPassable(cell) {
  return cell === CELL_ROAD || cell === CELL_ROOM || cell === CELL_DOOR;
}

function manhattan(a, b) {
  return Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]);
}

function astar(grid, start, end) {
  const cols = grid[0].length, rows = grid.length;
  const [sc, sr] = start, [ec, er] = end;
  if (!isPassable(grid[sr][sc]) || !isPassable(grid[er][ec])) return null;

  const key = (c, r) => `${c},${r}`;
  const open = [{ c: sc, r: sr, g: 0, h: manhattan(start, end), f: 0, parent: null }];
  open[0].f = open[0].g + open[0].h;
  const closed = new Set();
  const gScore = { [key(sc, sr)]: 0 };

  while (open.length > 0) {
    // 取 f 最小的（简单线性扫描，网格小够用）
    let bestIdx = 0;
    for (let i = 1; i < open.length; i++) {
      if (open[i].f < open[bestIdx].f) bestIdx = i;
    }
    const cur = open.splice(bestIdx, 1)[0];

    if (cur.c === ec && cur.r === er) {
      // 重建路径
      const path = [];
      let p = cur;
      while (p) { path.push([p.c, p.r]); p = p.parent; }
      return path.reverse();
    }

    closed.add(key(cur.c, cur.r));

    // 4 邻接
    const dirs = [[0, -1], [0, 1], [-1, 0], [1, 0]];
    for (const [dc, dr] of dirs) {
      const nc = cur.c + dc, nr = cur.r + dr;
      if (nc < 0 || nc >= cols || nr < 0 || nr >= rows) continue;
      if (!isPassable(grid[nr][nc])) continue;
      const k = key(nc, nr);
      if (closed.has(k)) continue;
      const tentativeG = cur.g + 1;
      if (gScore[k] !== undefined && tentativeG >= gScore[k]) continue;
      gScore[k] = tentativeG;
      const h = manhattan([nc, nr], end);
      open.push({ c: nc, r: nr, g: tentativeG, h, f: tentativeG + h, parent: cur });
    }
  }
  return null;
}

// ---- 路径缓存 ----
const PATH_CACHE_GRID = {};

function getGridPath(fromId, toId) {
  const key = `${fromId}->${toId}`;
  if (!PATH_CACHE_GRID[key]) {
    const from = ROOM_CENTERS[fromId];
    const to = ROOM_CENTERS[toId];
    const gridPath = astar(GRID_MAP, from, to);
    if (!gridPath) {
      console.warn(`A* 找不到路径: ${fromId} -> ${toId}`);
      PATH_CACHE_GRID[key] = [gridToScreen(...from), gridToScreen(...to)];
    } else {
      PATH_CACHE_GRID[key] = gridPath.map(([c, r]) => gridToScreen(c, r));
    }
  }
  return PATH_CACHE_GRID[key];
}

// ---- 暴露到全局（避免引入 ES modules） ----
window.GRID = GRID;
window.GRID_MAP = GRID_MAP;
window.ROOM_CENTERS = ROOM_CENTERS;
window.ROOMS_DEF = ROOMS_DEF;
window.PLAZA_CENTER = PLAZA_CENTER;
window.gridToScreen = gridToScreen;
window.screenToGrid = screenToGrid;
window.astar = astar;
window.getGridPath = getGridPath;