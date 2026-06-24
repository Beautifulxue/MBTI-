// 与后端 grid.py 严格保持一致。
// 任何修改都必须在 Python 端同步。

// 64 列 × 48 行 tile，32px，无偏移 → 2048×1536 px
export const GRID = {
  cols: 64,
  rows: 48,
  cell: 32,
  ox: 0,
  oy: 0,
} as const;

export const CELL_WALL = 0;
export const CELL_ROAD = 1;
export const CELL_ROOM = 2;
export const CELL_DOOR = 3;

// 旧 API 兼容字段（town.py 不再用，但前端如要调 ROOMS_DEF 不要报错）
export const ROOMS_DEF: Record<string, unknown> = {};
export const PLAZA_CENTER: [number, number] = [31, 24];

// 与后端 town.py LOCATIONS 完全对齐（像素中心点）
export const LOCATIONS: { id: string; name: string; x: number; y: number; emoji: string }[] = [
  { id: 'cafe',    name: '咖啡馆',   x:  272, y:  528, emoji: '☕' },
  { id: 'library', name: '图书馆',   x: 1616, y:  272, emoji: '📚' },
  { id: 'plaza',   name: '中央广场', x: 1008, y:  784, emoji: '🏛️' },
  { id: 'park',    name: '公园',     x:  336, y: 1200, emoji: '🌳' },
  { id: 'gym',     name: '健身房',   x: 1520, y:  976, emoji: '🏃' },
  { id: 'home',    name: '家',       x: 1040, y: 1424, emoji: '🏠' },
];

/** 像素坐标系 = grid 坐标（无偏移） */
export function cellToXY(c: number, r: number): [number, number] {
  return [GRID.ox + c * GRID.cell + GRID.cell / 2, GRID.oy + r * GRID.cell + GRID.cell / 2];
}

export function xyToCell(x: number, y: number): [number, number] {
  return [
    Math.floor((x - GRID.ox) / GRID.cell),
    Math.floor((y - GRID.oy) / GRID.cell),
  ];
}

/** 16 种 MBTI 配色——按四个字母维度派色，让相近类型同色相。 */
const mbtiColor = (a: string, b: string, c: string, d: string) => {
  const hue = a === 'E' ? 25 : 200;
  const sat = c === 'N' ? 70 : 55;
  const light = b === 'T' ? 55 : 65;
  const adj = d === 'J' ? 5 : -5;
  return `hsl(${hue} ${sat}% ${light + adj}%)`;
};

export function mbtiColorOf(mbti: string): string {
  if (mbti.length !== 4) return '#888';
  return mbtiColor(mbti[0], mbti[1], mbti[2], mbti[3]);
}

export const VIEW_W = GRID.cols * GRID.cell; // 2048
export const VIEW_H = GRID.rows * GRID.cell; // 1536
