import type { MetaInfo, TownEvent, TownSnapshot } from './types';

const BASE = (import.meta.env.VITE_API_BASE as string | undefined) ?? '';

/**
 * 拉取小镇全量快照。
 * 失败抛 Error，由 hooks 层重试。
 */
export async function fetchState(): Promise<TownSnapshot> {
  const r = await fetch(`${BASE}/api/state`);
  if (!r.ok) throw new Error(`state ${r.status}`);
  return r.json();
}

export async function fetchEvents(n = 30): Promise<TownEvent[]> {
  const r = await fetch(`${BASE}/api/events?n=${n}`);
  if (!r.ok) throw new Error(`events ${r.status}`);
  return r.json();
}

export async function fetchMeta(): Promise<MetaInfo> {
  const r = await fetch(`${BASE}/api/meta`);
  if (!r.ok) throw new Error(`meta ${r.status}`);
  return r.json();
}
