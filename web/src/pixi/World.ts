import { Application } from 'pixi.js';
import { Viewport } from 'pixi-viewport';
import { StaticMap } from './StaticMap';
import { PlayerSprite } from './PlayerSprite';
import { LOCATIONS, VIEW_H, VIEW_W } from './constants';
import type { Location, TownEvent, TownSnapshot } from '../api/types';

interface InitOpts {
  host: HTMLElement;
  onSelect: (agentId: number) => void;
}

/**
 * 把 Pixi Application、Viewport、StaticMap、Player 列表封装到一个类。
 * React 端只持有 worldRef，每帧 / 每次拉新 snapshot 调用 update。
 *
 * PIXI v8 关键点：
 *  - `await app.init({...})` 异步初始化
 *  - 通过 `app.canvas` 拿到 canvas DOM（不再有 `app.view`）
 *  - 事件系统通过 `app.renderer.events` 获取（`EventSystem`）
 */
export class World {
  readonly app: Application;
  private _viewport!: Viewport;
  private _map!: StaticMap;
  private _players = new Map<number, PlayerSprite>();
  private _selectedId: number | null = null;
  private _onSelect: (id: number) => void;
  private _host: HTMLElement;
  private _serverEpochMs = 0;
  private _serverWallMs = 0;
  private _lastSnapshot: TownSnapshot | null = null;
  private _lastSpeech = new Map<number, number>();
  private _initialized = false;

  constructor(opts: InitOpts) {
    this._onSelect = opts.onSelect;
    this._host = opts.host;
    this.app = new Application();
    // Pixi v8：canvas 在 await app.init() 之后才存在，挂载挪到 init() 里
  }

  async init() {
    await this.app.init({
      background: 0x6fa56a,
      antialias: true,
      autoDensity: true,
      resolution: window.devicePixelRatio || 1,
      resizeTo: this._host,
    });
    // init 之后才有 canvas
    this.app.canvas.classList.add('canvas-host');
    this._host.appendChild(this.app.canvas);
    if (this._initialized) return;
    this._initialized = true;

    this._viewport = new Viewport({
      screenWidth: this.app.renderer.width,
      screenHeight: this.app.renderer.height,
      worldWidth: VIEW_W,
      worldHeight: VIEW_H,
      events: this.app.renderer.events,
    });
    this.app.stage.addChild(this._viewport);
    this._viewport.drag().pinch().wheel().decelerate();
    this._viewport.clampZoom({ minScale: 0.5, maxScale: 2.5 });
    this._viewport.fit();
    this._viewport.moveCenter(VIEW_W / 2, VIEW_H / 2);

    this._map = new StaticMap();
    this._viewport.addChild(this._map);

    this.app.ticker.add(() => this._tick());
    window.addEventListener('resize', this._onResize);
  }

  destroy() {
    window.removeEventListener('resize', this._onResize);
    try {
      this.app.destroy(true, { children: true, texture: true });
    } catch {
      /* ignore double-destroy */
    }
  }

  private _onResize = () => {
    if (!this._viewport) return;
    this._viewport.resize(this.app.renderer.width, this.app.renderer.height);
  };

  applySnapshot(snap: TownSnapshot) {
    this._serverEpochMs = Date.now();
    this._serverWallMs = snap.server_time * 1000;
    this._lastSnapshot = snap;

    const seen = new Set<number>();
    snap.agents.forEach((agent) => {
      seen.add(agent.id);
      let p = this._players.get(agent.id);
      if (!p) {
        p = new PlayerSprite(agent);
        // PIXI v8 事件绑定走 EventEmitter 风格
        p.eventMode = 'static';
        p.cursor = 'pointer';
        p.on('pointertap', () => this._onSelect(agent.id));
        this._viewport.addChild(p);
        this._players.set(agent.id, p);
      } else {
        p.setAgent(agent);
      }
    });
    for (const [id, p] of this._players) {
      if (!seen.has(id)) {
        try { p.destroy({ children: true }); } catch { /* */ }
        this._players.delete(id);
      }
    }
  }

  applyEvents(events: TownEvent[]) {
    if (!this._lastSnapshot) return;
    for (const ev of events) {
      if (ev.kind !== 'speak') continue;
      const agent = this._lastSnapshot.agents.find((a) => a.name === ev.agent);
      if (!agent) continue;
      const last = this._lastSpeech.get(agent.id) ?? 0;
      if (ev.time === last) continue;
      this._lastSpeech.set(agent.id, ev.time);
      const text = String((ev as { text?: string }).text ?? ev.content ?? '');
      const sprite = this._players.get(agent.id);
      if (sprite) sprite.showBubble(text.slice(0, 80));
    }
  }

  setSelected(id: number | null) {
    if (this._selectedId === id) return;
    if (this._selectedId != null) {
      this._players.get(this._selectedId)?.setSelected(false);
    }
    if (id != null) {
      this._players.get(id)?.setSelected(true);
    }
    this._selectedId = id;
  }

  focusAgent(id: number) {
    const p = this._players.get(id);
    if (!p) return;
    this._viewport.animate({ position: { x: p.x, y: p.y }, scale: 1.2, time: 400 });
  }

  private _tick = () => {
    // PIXI v8 ticker 回调参数是 Ticker 对象；Ticker.deltaMS / deltaFrame
    // 我们用 frame-based delta，从 Ticker 取不到就退回到 1
    const t = (this.app.ticker as unknown as { deltaMS?: number }).deltaMS ?? 16;
    const deltaFrame = t / 16;
    this._map?.tick(deltaFrame);

    if (!this._lastSnapshot) return;
    const nowServerMs = this._serverWallMs + (Date.now() - this._serverEpochMs);
    const nowSec = nowServerMs / 1000;
    for (const p of this._players.values()) {
      p.tickPosition(nowSec);
    }
  };

  static locById(id: string, all: Location[]): Location | undefined {
    return all.find((l) => l.id === id) ?? LOCATIONS.find((l) => l.id === id);
  }
}