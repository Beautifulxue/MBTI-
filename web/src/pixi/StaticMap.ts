import { Assets, Container, Rectangle, Sprite, Spritesheet, Texture } from 'pixi.js';
import {
  bgtiles,
  objmap,
  animatedsprites,
  tilesetpath,
  tiledim,
  tilesetpxw,
  tilesetpxh,
} from '../data/gentle';
import { GRID, VIEW_H, VIEW_W } from './constants';

/**
 * ai-town 风格的静态地图层。
 * 照搬 a16z-infra/ai-town/src/components/PixiStaticMap.tsx：
 *  1) 把 tileset 切成 numX × numY 个子纹理
 *  2) 按 bgtiles + objectTiles 在 (x*tiledim, y*tiledim) 位置 blit
 *  3) 加载 animatedsprites (campfire / sparkle / waterfall / windmill / splash) 并播放
 */
export class StaticMap extends Container {
  private _frameTicks: Array<(d: number) => void> = [];

  constructor() {
    super();
    void this._build();
  }

  /** 由 World 的 ticker 每帧调用 */
  tick(delta: number) {
    for (const f of this._frameTicks) f(delta);
  }

  private async _build() {
    const numX = Math.floor(tilesetpxw / tiledim);
    const numY = Math.floor(tilesetpxh / tiledim);

    // 1) 加载 tileset 并切成子纹理
    const baseTex = await Assets.load<Texture>(tilesetpath);
    const sub: Texture[] = new Array(numX * numY);
    for (let x = 0; x < numX; x++) {
      for (let y = 0; y < numY; y++) {
        const rect = new Rectangle(x * tiledim, y * tiledim, tiledim, tiledim);
        sub[x + y * numX] = new Texture({ source: baseTex.source, frame: rect });
      }
    }

    const screenX = GRID.cols; // 64
    const screenY = GRID.rows; // 48

    // 2) 背景 + 物体层 blit
    const allLayers = [...bgtiles, ...objmap];
    for (let i = 0; i < screenX * screenY; i++) {
      const x = i % screenX;
      const y = Math.floor(i / screenX);
      const xPx = x * tiledim;
      const yPx = y * tiledim;
      for (const layer of allLayers) {
        const tileIndex = layer[x][y];
        if (tileIndex === -1) continue;
        const t = sub[tileIndex];
        if (!t) continue;
        const s = new Sprite(t);
        s.x = xPx;
        s.y = yPx;
        this.addChild(s);
      }
    }

    // 3) 动画精灵（与 ai-town 同：campfire / sparkle / waterfall / windmill / splash）
    await this._addAnimatedSprites();

    // 命中区域：整张地图都可点
    this.eventMode = 'static';
    this.hitArea = {
      contains: (px: number, py: number) =>
        px >= 0 && px < VIEW_W && py >= 0 && py < VIEW_H,
    } as never;
  }

  private async _addAnimatedSprites() {
    // 按 sheet 分组
    const bySheet = new Map<string, typeof animatedsprites>();
    for (const sp of animatedsprites) {
      if (!bySheet.has(sp.sheet)) bySheet.set(sp.sheet, []);
      bySheet.get(sp.sheet)!.push(sp);
    }

    for (const [sheetName, sprites] of bySheet) {
      try {
        const jsonUrl = `/assets/spritesheets/${sheetName}`;
        const pngName = sheetName === 'gentlesplash.json' ? 'gentlewaterfall32.png' : sheetName.replace(/\.json$/, '.png');
        const pngUrl = `/assets/spritesheets/${pngName}`;

        // fetch JSON 解析（ai-town 是 .json 描述符）
        const resp = await fetch(jsonUrl);
        if (!resp.ok) throw new Error(`fetch ${jsonUrl} ${resp.status}`);
        const json = (await resp.json()) as import('pixi.js').SpritesheetData;

        const sheetTex = await Assets.load<Texture>(pngUrl);
        const sheet = new Spritesheet(sheetTex, json);
        await sheet.parse();

        for (const sp of sprites) {
          const anim = sheet.animations[sp.animation];
          if (!anim) continue;
          const frames = anim as Texture[];
          if (!frames.length) continue;
          const pixi = new Sprite(frames[0]);
          pixi.x = sp.x;
          pixi.y = sp.y;
          pixi.width = sp.w;
          pixi.height = sp.h;
          this.addChild(pixi);

          // 手动帧切换（PIXI v8 没有显式 AnimatedSprite）
          let frame = 0;
          const speed = 0.15;
          let acc = 0;
          this._frameTicks.push((delta) => {
            acc += delta * speed;
            while (acc >= 1) {
              acc -= 1;
              frame = (frame + 1) % frames.length;
              pixi.texture = frames[frame];
            }
          });
        }
      } catch (e) {
        console.warn(`[StaticMap] failed to load sheet ${sheetName}:`, e);
      }
    }
  }
}
