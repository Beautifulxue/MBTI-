/* ============================================================
   Phaser 小镇人物层
   负责：16 个 MBTI 人物容器 + 走路动画 + 头顶对话气泡
   地图、装饰、地点、关系连线仍由 SVG 层（app.js）画。
   ============================================================ */

(function () {
  // ---- Phaser Scene：人物层 ----
  class TownScene extends Phaser.Scene {
    constructor() {
      super({ key: "TownScene" });
      this.characters = {};      // agentId -> { container, body, head, halo, nameText, shadow, walking, currentLoc, currentPos }
      this.bubbles = {};         // agentId -> { container, text, bg, createdAt, fadeStart }
      this.walkStates = {};     // agentId -> { path, startedAt, duration }
      this.lastTickLocations = {}; // agentName -> locationId (用于跨 tick 检测 move)
    }

    preload() {
      // 占位规则：尝试加载每个 MBTI 的贴图；缺失的用代码绘制
      const MBTIS = [
        "INTJ","INTP","ENTJ","ENTP","INFJ","INFP","ENFJ","ENFP",
        "ISTJ","ISFJ","ESTJ","ESFJ","ISTP","ISFP","ESTP","ESFP",
      ];
      for (const mbti of MBTIS) {
        const path = `assets/characters/${mbti}.png`;
        // load 不存在的文件会触发 loaderror 事件，但不会崩溃；我们会用 Graphics 兜底
        this.load.image(mbti, path);
      }
    }

    create() {
      // 半透明背景：让 SVG 地图（位于下层）能透出来
      this.cameras.main.setBackgroundColor("rgba(0,0,0,0)");

      // 监听：每帧更新
      this.events.on("update", this.onUpdate, this);

      // 暴露给 app.js 调用的 API
      window.PhaserTown = {
        updateAgents: (agents) => this.updateAgents(agents),
        spawnBubble: (agentId, name, text) => this.spawnBubble(agentId, name, text),
        highlightTarget: (agentId) => this.highlightTarget(agentId),
        onMove: (agentName, fromLoc, toLoc) => this.startWalk(agentName, fromLoc, toLoc),
      };
    }

    // ---- 构建 / 更新单个人物 ----
    makeCharacter(agent) {
      const id = agent.id;
      if (this.characters[id]) return this.characters[id];

      const cx = 0, cy = 0;
      const container = this.add.container(cx, cy);
      container.setSize(40, 40);
      container.setInteractive(
        new Phaser.Geom.Circle(0, 0, 18),
        Phaser.Geom.Circle.Contains
      );
      container.on("pointerdown", () => {
        if (typeof window.showDetail === "function") window.showDetail(id);
      });

      // 阴影
      const shadow = this.add.ellipse(0, 8, 22, 6, 0x000000, 0.25);
      container.add(shadow);

      // 身体（圆盘）
      const colorHex = this.mbtiColor(agent.mbti);
      const colorInt = Phaser.Display.Color.HexStringToColor(colorHex).color;
      const body = this.add.circle(0, 0, 12, colorInt);
      body.setStrokeStyle(1.4, 0x2a1f14);
      container.add(body);

      // 头部
      const head = this.add.circle(0, 0, 7, 0xf5d5b8);
      head.setStrokeStyle(1, 0x2a1f14);
      container.add(head);

      // 头顶光环
      const halo = this.add.circle(0, 0, 14, colorInt, 0);
      halo.setStrokeStyle(1.5, colorInt);
      halo.setAlpha(0.7);
      container.add(halo);

      // 名字
      const nameText = this.add.text(0, 22, agent.name, {
        fontFamily: "Kaiti SC, STKaiti, KaiTi, serif",
        fontSize: "12px",
        color: "#2a1f14",
        stroke: "#fbf5e6",
        strokeThickness: 3,
      }).setOrigin(0.5);
      container.add(nameText);

      // MBTI 标识
      const tag = this.add.text(0, -22, agent.mbti, {
        fontFamily: "monospace",
        fontSize: "9px",
        color: "#4a3c2a",
        backgroundColor: "rgba(251,245,230,0.85)",
        padding: { x: 3, y: 1 },
      }).setOrigin(0.5);
      container.add(tag);

      // 尝试加载贴图（如果存在，会在 onAssetLoad 里替换 body/head）
      const tex = this.textures.get(agent.mbti);
      if (tex && tex.key === agent.mbti) {
        // 贴图存在：用 sprite 替换
        const sprite = this.add.image(0, 0, agent.mbti);
        sprite.setDisplaySize(32, 32);
        container.addAt(sprite, 0); // 放在最下层（在阴影下）
        // 把代码绘制的 body/head 隐藏
        body.setVisible(false);
        head.setVisible(false);
        halo.setVisible(false);
      }

      this.characters[id] = {
        container, body, head, halo, nameText, shadow, tag,
        walking: false, currentLoc: agent.location, currentPos: null,
      };
      return this.characters[id];
    }

    // ---- 拉取新 agent 列表时调用 ----
    updateAgents(agents) {
      // 检测 move：跨 tick 比对每个 agent 的 location
      for (const a of agents) {
        const prev = this.lastTickLocations[a.name];
        if (prev && prev !== a.location) {
          // 触发走路
          this.startWalk(a.name, prev, a.location);
        }
        this.lastTickLocations[a.name] = a.location;
      }

      // 创建 / 更新每个 character
      for (const a of agents) {
        const c = this.makeCharacter(a);
        c.currentLoc = a.location;
      }

      // 把已消失的 agent 移除
      const liveIds = new Set(agents.map(a => a.id));
      for (const id in this.characters) {
        if (!liveIds.has(Number(id))) {
          this.characters[id].container.destroy();
          delete this.characters[id];
        }
      }
    }

    // ---- 启动走路 ----
    startWalk(agentName, fromLoc, toLoc) {
      // 找 agent id
      const agentId = this.findAgentIdByName(agentName);
      if (agentId == null) return;
      // 用 grid.js 的 getGridPath 算路径
      const path = (typeof window.getGridPath === "function")
        ? window.getGridPath(fromLoc, toLoc)
        : null;
      if (!path || path.length < 2) {
        // 没有路径：瞬间到目标
        const stand = (typeof window.ROOM_CENTERS !== "undefined")
          ? window.ROOM_CENTERS[toLoc] : null;
        if (stand && typeof window.gridToScreen === "function") {
          const [x, y] = window.gridToScreen(stand[0], stand[1]);
          this.characters[agentId] && this.characters[agentId].container.setPosition(x, y);
        }
        return;
      }
      // 转成屏幕坐标
      const screenPath = path.map(([c, r]) => window.gridToScreen(c, r));
      this.walkStates[agentId] = {
        path: screenPath,
        startedAt: performance.now(),
        duration: Math.max(2000, screenPath.length * 220), // 一格 ~220ms
      };
    }

    findAgentIdByName(name) {
      for (const id in this.characters) {
        const c = this.characters[id];
        if (c.nameText && c.nameText.text === name) return Number(id);
      }
      return null;
    }

    // ---- 头顶气泡 ----
    spawnBubble(agentId, name, text) {
      const c = this.characters[agentId];
      if (!c) return;

      // 同一 agent 5s 内替换
      if (this.bubbles[agentId]) {
        const b = this.bubbles[agentId];
        const now = performance.now();
        if (now - b.createdAt < 5000) {
          b.text.setText(text.length > 30 ? text.slice(0, 30) + "…" : text);
          b.createdAt = now;
          b.fadeStart = now + 6500;
          b.bg.setFillStyle(0xfff8e3, 1);
          return;
        }
        // 旧的销毁
        b.container.destroy();
        delete this.bubbles[agentId];
      }

      // 截断 + 估算宽
      const display = text.length > 30 ? text.slice(0, 30) + "…" : text;
      const w = Math.max(80, display.length * 13 + 24);
      const h = 38;
      const cy = -32;  // 头顶 32px 上

      const container = this.add.container(0, cy);
      const bg = this.add.rectangle(0, 0, w, h, 0xfff8e3);
      bg.setStrokeStyle(1.5, 0x2a1f14);
      container.add(bg);
      // 三角尾巴
      const tail = this.add.triangle(0, h / 2 + 4, -6, 0, 6, 0, 0, 8, 0xfff8e3);
      tail.setStrokeStyle(1.5, 0x2a1f14);
      container.add(tail);
      // 名字
      const nameTxt = this.add.text(0, -h / 2 + 8, name, {
        fontFamily: "Kaiti SC, STKaiti, KaiTi, serif",
        fontSize: "11px",
        color: "#8a7b62",
      }).setOrigin(0.5);
      container.add(nameTxt);
      // 内容
      const txt = this.add.text(0, 6, display, {
        fontFamily: "PingFang SC, Microsoft YaHei, system-ui, sans-serif",
        fontSize: "13px",
        color: "#2a1f14",
      }).setOrigin(0.5);
      container.add(txt);

      // 弹出动画
      container.setScale(0.2);
      container.setAlpha(0);
      this.tweens.add({
        targets: container,
        scale: 1,
        alpha: 1,
        duration: 350,
        ease: "Back.easeOut",
      });

      c.container.add(container);
      this.bubbles[agentId] = {
        container, text: txt, bg, createdAt: performance.now(),
        fadeStart: performance.now() + 6500,
      };
    }

    // ---- 被点名者高亮 ----
    highlightTarget(agentId) {
      const c = this.characters[agentId];
      if (!c) return;
      this.tweens.add({
        targets: c.container,
        scale: 1.25,
        duration: 250,
        yoyo: true,
        hold: 1500,
        ease: "Sine.easeInOut",
      });
    }

    // ---- 每帧更新：走路 / 气泡淡出 ----
    onUpdate(time, delta) {
      // 走路推进
      for (const id in this.walkStates) {
        const w = this.walkStates[id];
        const c = this.characters[id];
        if (!c) continue;
        const elapsed = time - w.startedAt;
        const frac = Math.min(1, elapsed / w.duration);
        const [x, y] = pointOnScreenPath(w.path, frac);
        c.container.setPosition(x, y);
        // 走路动画：上下抖动 + 身体一压一弹
        const bob = Math.sin(elapsed / 100) * 1.5;
        c.body && c.body.setY(bob);
        c.head && c.head.setY(bob);
        c.halo && c.halo.setY(bob);
        c.shadow && c.shadow.setScale(1 - Math.abs(bob) * 0.05, 1 + Math.abs(bob) * 0.02);
        if (frac >= 1) {
          delete this.walkStates[id];
          c.body && c.body.setY(0);
          c.head && c.head.setY(0);
          c.halo && c.halo.setY(0);
        }
      }

      // 静态位置（不在走路中的 agent）：从 grid.js 的 ROOM_CENTERS 算屏幕位置
      for (const id in this.characters) {
        const c = this.characters[id];
        if (this.walkStates[id]) continue;
        const stand = (typeof window.ROOM_CENTERS !== "undefined")
          ? window.ROOM_CENTERS[c.currentLoc] : null;
        if (stand && typeof window.gridToScreen === "function") {
          const [x, y] = window.gridToScreen(stand[0], stand[1]);
          c.container.setPosition(x, y);
        }
      }

      // 气泡淡出
      for (const id in this.bubbles) {
        const b = this.bubbles[id];
        if (time >= b.fadeStart) {
          this.tweens.add({
            targets: b.container,
            alpha: 0,
            scale: 0.85,
            duration: 600,
            onComplete: () => {
              b.container.destroy();
              delete this.bubbles[id];
            },
          });
        }
      }
    }

    // ---- 工具 ----
    mbtiColor(mbti) {
      const colors = {
        INTJ: "#7a8aa8", INTP: "#5b8aaf", ENTJ: "#8a6aaf", ENTP: "#a06a9f",
        INFJ: "#7a9e5e", INFP: "#6fa590", ENFJ: "#c79236", ENFP: "#d68a3c",
        ISTJ: "#8a7a5a", ISFJ: "#7a96a8", ESTJ: "#b8785a", ESFJ: "#c4788a",
        ISTP: "#6a8e5a", ISFP: "#c2a85a", ESTP: "#c87535", ESFP: "#d76a8a",
      };
      return colors[mbti] || "#888";
    }
  }

  // ---- path 插值工具（不依赖 grid.js） ----
  function pointOnScreenPath(path, t) {
    if (!path || path.length === 0) return [0, 0];
    if (path.length === 1) return path[0];
    const segs = [];
    let total = 0;
    for (let i = 0; i < path.length - 1; i++) {
      const dx = path[i + 1][0] - path[i][0];
      const dy = path[i + 1][1] - path[i][1];
      const L = Math.hypot(dx, dy);
      segs.push({ L, cum: total + L });
      total += L;
    }
    if (total === 0) return path[0];
    const target = t * total;
    let acc = 0;
    for (let i = 0; i < segs.length; i++) {
      if (target <= segs[i].cum || i === segs.length - 1) {
        const segStart = acc;
        const local = segs[i].L > 0 ? (target - segStart) / segs[i].L : 0;
        const x = path[i][0] + (path[i + 1][0] - path[i][0]) * local;
        const y = path[i][1] + (path[i + 1][1] - path[i][1]) * local;
        return [x, y];
      }
      acc = segs[i].cum;
    }
    return path[path.length - 1];
  }

  // ---- Phaser 启动 ----
  function startPhaser() {
    if (typeof Phaser === "undefined") {
      console.error("Phaser not loaded");
      return;
    }
    const config = {
      type: Phaser.AUTO,
      parent: "phaser-stage",
      width: 1000,
      height: 600,
      transparent: true,
      scene: [TownScene],
      scale: {
        mode: Phaser.Scale.NONE,
        autoCenter: Phaser.Scale.CENTER_BOTH,
      },
    };
    window.phaserGame = new Phaser.Game(config);
  }

  // 等 DOM + Phaser 都加载好
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", startPhaser);
  } else {
    startPhaser();
  }
})();
