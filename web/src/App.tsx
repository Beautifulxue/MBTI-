import { useEffect, useMemo, useState } from 'react';
import { TopBar } from './components/TopBar';
import { GameStage } from './components/GameStage';
import { PlayerDetails } from './components/PlayerDetails';
import { EventStream } from './components/EventStream';
import { useTownData } from './hooks/usePolling';
import type { TownData } from './hooks/usePolling';

const initial: TownData = {
  snapshot: null,
  events: [],
  meta: null,
  online: false,
  tick: 0,
  error: null,
};

export default function App() {
  const { data } = useTownData(initial);
  const [selectedId, setSelectedId] = useState<number | null>(null);

  const selectedAgent = useMemo(() => {
    if (selectedId == null) return null;
    return data.snapshot?.agents.find((a) => a.id === selectedId) ?? null;
  }, [data.snapshot, selectedId]);

  // 当 agent 列表变化时如果选中的 agent 已被移除，关闭面板
  useEffect(() => {
    if (selectedId != null && data.snapshot && !data.snapshot.agents.some((a) => a.id === selectedId)) {
      setSelectedId(null);
    }
  }, [data.snapshot, selectedId]);

  return (
    <div className="min-h-screen flex flex-col">
      <TopBar tick={data.tick} online={data.online} meta={data.meta} />

      <main className="flex-1 px-4 py-3 max-w-[1400px] w-full mx-auto">
        <div className="game-frame grid grid-rows-[480px_1fr] lg:grid-rows-1 lg:grid-cols-[1fr_360px] min-h-[520px]">
          <div className="relative bg-[#3a241a] overflow-hidden">
            <GameStage
              snapshot={data.snapshot}
              events={data.events}
              selectedId={selectedId}
              onSelect={setSelectedId}
            />
            <div className="absolute bottom-2 left-3 text-[11px] text-brown-100/80 pointer-events-none">
              ✦ 点击地图上的居民查看他的故事 ✦
            </div>
            {data.error && (
              <div className="absolute top-2 left-3 text-[11px] text-rose-300 bg-black/40 px-2 py-1 rounded">
                后端连接异常：{data.error}
              </div>
            )}
          </div>

          <aside className="bg-brown-900/40 p-3 space-y-3 overflow-y-auto">
            <PlayerDetails
              agent={selectedAgent}
              onClose={() => setSelectedId(null)}
            />
            <EventStream events={data.events} />
          </aside>
        </div>
      </main>
    </div>
  );
}
