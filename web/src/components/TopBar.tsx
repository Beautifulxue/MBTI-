import type { MetaInfo } from '../api/types';

interface Props {
  tick: number;
  online: boolean;
  meta: MetaInfo | null;
}

export function TopBar({ tick, online, meta }: Props) {
  return (
    <header className="topbar">
      <h1>MBTI 小镇</h1>
      <div className="flex items-center gap-3 text-sm">
        <span className="text-brown-100">
          时间 <b className="ml-1">t={tick}</b>
        </span>
        <span className="text-brown-100">
          模型 <b className="ml-1">{meta?.model ?? '—'}</b>
        </span>
        <span className="text-brown-300 text-xs">
          居民 {meta?.agent_count ?? '—'} · 周期 {meta?.tick_interval ?? '—'}s
        </span>
        <span className={`dot ${online ? 'online' : ''}`} title={online ? '已连接' : '掉线'} />
      </div>
    </header>
  );
}
