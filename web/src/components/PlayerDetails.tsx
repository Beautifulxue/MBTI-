import type { AgentState, Relationship } from '../api/types';
import { mbtiColorOf } from '../pixi/constants';

interface Props {
  agent: AgentState | null;
  onClose: () => void;
}

const radarAxes = ['E/I', 'S/N', 'T/F', 'J/P'];

function mbtiRadar(mbti: string): number[] {
  // 把 4 个字母归一为 0/1：E/S/T/J = 1
  return mbti.split('').map((c) => ('ESTJ'.includes(c) ? 1 : 0));
}

function radarPoints(values: number[]): string {
  const cx = 100, cy = 100, r = 70;
  return values
    .map((v, i) => {
      const a = (Math.PI * 2 * i) / values.length - Math.PI / 2;
      const x = cx + Math.cos(a) * r * v;
      const y = cy + Math.sin(a) * r * v;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');
}

function relEmoji(r: Relationship) {
  if (r.sentiment === 'like') return '♥';
  if (r.sentiment === 'dislike') return '✦';
  return '·';
}

function relColor(r: Relationship) {
  if (r.sentiment === 'like') return 'text-rose-600';
  if (r.sentiment === 'dislike') return 'text-amber-700';
  return 'text-stone-500';
}

export function PlayerDetails({ agent, onClose }: Props) {
  if (!agent) return null;
  const color = mbtiColorOf(agent.mbti);
  return (
    <section className="panel relative">
      <button
        onClick={onClose}
        className="absolute right-2 top-2 text-brown-700 hover:text-brown-900 text-xl leading-none"
        aria-label="关闭"
      >
        ×
      </button>
      <h2 style={{ color }}>
        {agent.name}
      </h2>
      <div className="flex gap-2 mb-2">
        <span className="badge" style={{ background: color }}>{agent.mbti}</span>
        <span className="badge light">{agent.label}</span>
      </div>
      <p className="text-sm">
        <b>此刻：</b>{agent.status}
        <br />
        <b>所在：</b>{agent.location}
      </p>

      <div className="mt-3 text-xs font-semibold text-brown-700">性格画像</div>
      <svg viewBox="0 0 200 200" className="w-full h-40">
        <polygon points="100,30 170,100 100,170 30,100" fill="none" stroke="#a87142" strokeWidth="1" />
        <polygon points={radarPoints(mbtiRadar(agent.mbti))} fill={color} fillOpacity="0.55" stroke={color} strokeWidth="2" />
        {radarAxes.map((axis, i) => {
          const a = (Math.PI * 2 * i) / 4 - Math.PI / 2;
          const x = 100 + Math.cos(a) * 90;
          const y = 100 + Math.sin(a) * 90;
          return (
            <text key={axis} x={x} y={y} fontSize="9" textAnchor="middle" fill="#6e4429">{axis}</text>
          );
        })}
      </svg>

      <div className="mt-2 text-xs font-semibold text-brown-700">性格侧写</div>
      <p className="text-xs leading-relaxed">{agent.traits.join('、')}</p>

      <div className="mt-2 text-xs font-semibold text-brown-700">说话风格</div>
      <p className="text-xs leading-relaxed">{agent.speaking_style}</p>

      {agent.relationships.length > 0 && (
        <>
          <div className="mt-2 text-xs font-semibold text-brown-700">人际关系</div>
          <ul className="text-xs space-y-1 mt-1 max-h-32 overflow-y-auto">
            {agent.relationships.map((r, i) => (
              <li key={i} className={`flex gap-1 ${relColor(r)}`}>
                <span className="w-4 inline-block text-center">{relEmoji(r)}</span>
                <span className="font-semibold">{r.target_name}</span>
                <span className="text-stone-500">（{r.target_mbti}）</span>
                <span className="ml-auto">{r.score}</span>
              </li>
            ))}
          </ul>
        </>
      )}

      {agent.memory.length > 0 && (
        <>
          <div className="mt-2 text-xs font-semibold text-brown-700">近期记忆</div>
          <ul className="text-xs space-y-1 mt-1 max-h-32 overflow-y-auto">
            {agent.memory.slice(-5).map((m, i) => (
              <li key={i} className="text-stone-600">
                <span className="text-stone-400">t={m.time}</span> {m.content}
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}
