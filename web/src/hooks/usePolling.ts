import { useEffect, useRef, useState } from 'react';
import { fetchEvents, fetchMeta, fetchState } from '../api/client';
import type { MetaInfo, TownEvent, TownSnapshot } from '../api/types';

export interface TownData {
  snapshot: TownSnapshot | null;
  events: TownEvent[];
  meta: MetaInfo | null;
  online: boolean;
  /** 后端最新一次 tick 的 sim time */
  tick: number;
  error: string | null;
}

/**
 * 轮询 /api/state + /api/events + /api/meta。
 * state 拉取周期 = 1s（按 tick_interval 自适应，但最低 800ms 最高 3s）。
 * events 拉取周期 = 1.5s。
 */
export function useTownData(initial: TownData): {
  data: TownData;
  reloadEvents: () => void;
} {
  const [data, setData] = useState<TownData>(initial);
  const lastEventTime = useRef(0);
  const dataRef = useRef(data);
  dataRef.current = data;

  useEffect(() => {
    let alive = true;
    const tickState = async () => {
      try {
        const snap = await fetchState();
        if (!alive) return;
        setData((d) => ({ ...d, snapshot: snap, online: true, error: null, tick: snap.time }));
      } catch (e) {
        if (!alive) return;
        setData((d) => ({ ...d, online: false, error: String(e) }));
      }
    };
    const tickEvents = async () => {
      try {
        const evs = await fetchEvents(40);
        if (!alive) return;
        // 取最大 time 作为去重基准
        const maxT = evs.reduce((m, e) => Math.max(m, e.time), lastEventTime.current);
        lastEventTime.current = maxT;
        setData((d) => ({ ...d, events: evs }));
      } catch {
        /* ignore */
      }
    };
    const tickMeta = async () => {
      try {
        const m = await fetchMeta();
        if (!alive) return;
        setData((d) => ({ ...d, meta: m }));
      } catch {
        /* ignore */
      }
    };

    void tickState();
    void tickEvents();
    void tickMeta();
    const sI = window.setInterval(tickState, 1500);
    const eI = window.setInterval(tickEvents, 1500);
    const mI = window.setInterval(tickMeta, 10000);
    return () => {
      alive = false;
      window.clearInterval(sI);
      window.clearInterval(eI);
      window.clearInterval(mI);
    };
  }, []);

  const reloadEvents = () => {
    void (async () => {
      try {
        const evs = await fetchEvents(60);
        setData((d) => ({ ...d, events: evs }));
      } catch {
        /* ignore */
      }
    })();
  };

  return { data, reloadEvents };
}
