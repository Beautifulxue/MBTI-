import { Container, Graphics, Text } from 'pixi.js';
import { LOCATIONS, cellToXY, mbtiColorOf } from './constants';
import type { AgentState } from '../api/types';

/**
 * 单个 NPC 的渲染容器：底圈 + 简笔小人 + MBTI 角标 + 头顶气泡。
 * 用 path + path_started_at + path_duration_ms 在每帧插值位置，
 * 与后端 agent._execute() 中的 path timeline 严格一致。
 *
 * PIXI v8 适配：
 *  - 不再有 `lineStyle()`，改为 `setStrokeStyle({...})`
 *  - 不再 import Sprite/Texture（占位）
 */
export class PlayerSprite extends Container {
  readonly agentId: number;
  private _shadow: Graphics;
  private _body: Container;
  private _bubble: Container | null = null;
  private _selectionRing: Graphics;
  private _nameLabel: Text;
  private _mbtiLabel: Text;

  constructor(public agent: AgentState) {
    super();
    this.agentId = agent.id;
    this.eventMode = 'static';
    this.cursor = 'pointer';

    this._shadow = new Graphics();
    this.addChild(this._shadow);

    this._body = new Container();
    this.addChild(this._body);

    this._selectionRing = new Graphics();
    this.addChild(this._selectionRing);

    this._nameLabel = new Text('', {
      fontFamily: 'Hanken Grotesk, sans-serif',
      fontSize: 11,
      fontWeight: '600',
      fill: 0xfdf8f3,
      stroke: { color: 0x3a241a, width: 3 },
    });
    this._nameLabel.anchor.set(0.5);
    this._nameLabel.y = -28;
    this.addChild(this._nameLabel);

    this._mbtiLabel = new Text('', {
      fontFamily: 'Press Start 2P, monospace',
      fontSize: 8,
      fill: 0xfdf8f3,
      stroke: { color: 0x3a241a, width: 2 },
    });
    this._mbtiLabel.anchor.set(0.5);
    this._mbtiLabel.y = 22;
    this.addChild(this._mbtiLabel);

    this.refresh();
  }

  setSelected(on: boolean) {
    this._selectionRing.clear();
    if (on) {
      this._selectionRing.setStrokeStyle({ width: 2, color: 0xffd76b, alpha: 0.9 });
      this._selectionRing.circle(0, 0, 20);
      this._selectionRing.stroke();
    }
  }

  setAgent(agent: AgentState) {
    this.agent = agent;
    this.refresh();
  }

  /** 头顶气泡：显示一段对话文字，ttlMs 后自动消失。 */
  showBubble(text: string, ttlMs = 5000) {
    if (this._bubble) this._bubble.destroy({ children: true });
    const c = new Container();

    const padding = 8;
    const maxW = 200;
    const t = new Text(text, {
      fontFamily: 'Hanken Grotesk, sans-serif',
      fontSize: 12,
      fill: 0x3a241a,
      wordWrap: true,
      wordWrapWidth: maxW,
    });
    t.x = padding;
    t.y = padding;
    const w = Math.min(maxW, t.width);
    const h = t.height;
    const bg = new Graphics();
    bg.roundRect(0, 0, w + padding * 2, h + padding * 2 + 1, 8).fill({ color: 0xfdf8f3 });
    bg.setStrokeStyle({ width: 1, color: 0xa87142 });
    bg.roundRect(0, 0, w + padding * 2, h + padding * 2, 8).stroke();
    // 气泡尖角
    bg.moveTo(w / 2 + padding - 6, h + padding * 2);
    bg.lineTo(w / 2 + padding, h + padding * 2 + 6);
    bg.lineTo(w / 2 + padding + 6, h + padding * 2);
    bg.closePath();
    bg.fill({ color: 0xfdf8f3 });
    c.addChild(bg);
    c.addChild(t);
    c.x = -((w + padding * 2) / 2);
    c.y = -50 - (h + padding * 2);
    this._bubble = c;
    this.addChild(c);

    setTimeout(() => {
      if (this._bubble === c) {
        c.destroy({ children: true });
        this._bubble = null;
      }
    }, ttlMs);
  }

  private refresh() {
    this._body.removeChildren();

    const colorStr = mbtiColorOf(this.agent.mbti);
    const m = colorStr.match(/hsl\(\s*(\d+)\s+(\d+)%\s+(\d+)%\s*\)/);
    let pixiColor = 0x8a8a8a;
    if (m) {
      const h = +m[1] / 360, s = +m[2] / 100, l = +m[3] / 100;
      pixiColor = hslToHex(h, s, l);
    }

    const head = new Graphics();
    head.circle(0, -8, 7).fill({ color: 0xfdf8f3 }).stroke({ width: 1, color: 0x3a241a });
    head.circle(-2, -9, 1.2).fill({ color: 0x3a241a });
    head.circle(2, -9, 1.2).fill({ color: 0x3a241a });
    this._body.addChild(head);

    const body = new Graphics();
    body.roundRect(-8, 0, 16, 14, 4).fill({ color: pixiColor }).stroke({ width: 1, color: 0x3a241a });
    this._body.addChild(body);

    const tag = new Text(this.agent.mbti, {
      fontFamily: 'Press Start 2P, monospace',
      fontSize: 6,
      fill: 0xfdf8f3,
    });
    tag.anchor.set(0.5);
    tag.x = 0;
    tag.y = 8;
    this._body.addChild(tag);

    this._nameLabel.text = this.agent.name;
    this._mbtiLabel.text = this.agent.label;

    // 阴影
    this._shadow.clear();
    this._shadow.ellipse(0, 18, 14, 5).fill({ color: 0x000000, alpha: 0.25 });
  }

  /** 每帧调用：根据当前 path 与经过的时间计算实际位置。 */
  tickPosition(nowSec: number) {
    const { path, path_started_at, path_duration_ms } = this.agent;
    if (!path || path.length < 2) {
      const loc = locationCenter(this.agent.location);
      if (loc) {
        this.x = loc[0];
        this.y = loc[1];
      }
      return;
    }
    const t = (nowSec - path_started_at) * 1000;
    const u = Math.max(0, Math.min(1, t / Math.max(1, path_duration_ms)));
    const segCount = path.length - 1;
    const segF = u * segCount;
    const i = Math.min(segCount - 1, Math.floor(segF));
    const frac = segF - i;
    const [c0, r0] = path[i];
    const [c1, r1] = path[i + 1];
    const [x0, y0] = cellToXY(c0, r0);
    const [x1, y1] = cellToXY(c1, r1);
    this.x = x0 + (x1 - x0) * frac;
    this.y = y0 + (y1 - y0) * frac;
  }
}

function locationCenter(locId: string): [number, number] | null {
  const loc = LOCATIONS.find((l) => l.id === locId);
  return loc ? [loc.x, loc.y] : null;
}

function hslToHex(h: number, s: number, l: number): number {
  const k = (n: number) => (n + h * 12) % 12;
  const a = s * Math.min(l, 1 - l);
  const f = (n: number) => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
  const to255 = (x: number) => Math.round(255 * x);
  return (to255(f(0)) << 16) | (to255(f(8)) << 8) | to255(f(4));
}