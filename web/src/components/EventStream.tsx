import type { TownEvent } from '../api/types';

interface Props {
  events: TownEvent[];
}

const kindEmoji: Record<string, string> = {
  system: '✨',
  move: '🚶',
  speak: '💬',
  do: '⚙️',
};

export function EventStream({ events }: Props) {
  // 倒序展示，最新在上
  const list = [...events].reverse();
  return (
    <section className="panel">
      <h2>📜 小镇见闻录</h2>
      <ul className="text-xs space-y-1 max-h-[60vh] overflow-y-auto pr-1">
        {list.length === 0 && <li className="text-stone-500">尚无记录……</li>}
        {list.map((ev, i) => (
          <li key={i} className="leading-snug border-b border-brown-100 pb-1">
            <span className="mr-1">{kindEmoji[ev.kind] ?? '·'}</span>
            <span className="text-stone-400 mr-1">t={ev.time}</span>
            {ev.agent && (
              <span className="font-semibold text-brown-700 mr-1">
                {ev.agent}
                {ev.mbti && <span className="ml-1 text-[10px] text-stone-500">({ev.mbti})</span>}
              </span>
            )}
            {ev.location && <span className="text-stone-500 mr-1">@ {ev.location}</span>}
            <span>{ev.content}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
