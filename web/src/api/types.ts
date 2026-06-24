// 与后端 Town.snapshot() / Agent.to_dict() / recent_events() 完全对齐。
// 见 town.py:143 与 agent.py:290。

export interface Location {
  id: string;
  name: string;
  x: number;
  y: number;
  emoji: string;
}

export interface Relationship {
  /** 被关系方 id（-1 表示单向的全局"性格印象"） */
  target_id: number;
  target_name: string;
  target_mbti: string;
  /** like | dislike | neutral */
  sentiment: 'like' | 'dislike' | 'neutral';
  /** 0-100，数值越高代表关系越强 */
  score: number;
  reason: string;
}

export interface MemoryItem {
  time: number;
  content: string;
}

export interface AgentState {
  id: number;
  name: string;
  mbti: string;
  label: string;
  location: string;
  status: string;
  speaking_style: string;
  traits: string[];
  memory: MemoryItem[];
  relationships: Relationship[];
  /** 路径点 [[c, r], ...]，空表示静止 */
  path: [number, number][];
  /** epoch ms（来自 time.time() * 1000）路径起点 */
  path_started_at: number;
  /** 该段路径总时长（ms） */
  path_duration_ms: number;
}

export interface TownSnapshot {
  time: number;
  /** epoch 秒 */
  server_time: number;
  last_step_ts: number;
  locations: Location[];
  agents: AgentState[];
}

export type EventKind = 'system' | 'move' | 'speak' | 'do';

export interface TownEvent {
  time: number;
  kind: EventKind;
  agent: string | null;
  mbti: string | null;
  location: string | null;
  content: string;
  /** 额外字段，如 speak 会有 text / hearers */
  [key: string]: unknown;
}

export interface MetaInfo {
  provider: string;
  model: string;
  tick_interval: number;
  agent_count: number;
}
