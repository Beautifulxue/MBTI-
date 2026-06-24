# 🏘️ MBTI 小镇

代码由 AI 生成（目前在学习中）

一个类似 [斯坦福小镇（Generative Agents）](https://arxiv.org/abs/2304.03442) 的模拟项目：**16 个具备不同 MBTI 性格的智能体**在一个小镇里自主生活、移动、对话，并用 LLM 驱动它们的决策。前端基于 [a16z-infra/ai-town](https://github.com/a16z-infra/ai-town) 风格的 React + Pixi.js 8 实时渲染。

![Pixi 渲染预览](docs/images/render-preview.png)

*示意图。真实效果请跑 `npm --prefix web run dev` 看浏览器（Vite HMR 5173 + FastAPI 8000）*

## ✨ 特性

- **16 种 MBTI 全覆盖** —— 每种类型都有独立的性格画像、说话风格、偏好地点
- **LLM 驱动决策** —— 每个时间步让大模型决定 agent 下一步：移动 / 说话 / 做事
- **性格化对话** —— agent 之间对话会体现各自 MBTI 的语气和价值观
- **简单记忆系统** —— agent 记住近期经历，作为后续决策上下文（V1 简化版）
- **Pixi.js 8 渲染** —— ai-town 风格的 tile-based 地图，2048×1536 像素，支持拖拽/缩放
- **栅格 + A\* 寻路** —— 64×48 / 32px 栅格，agent 沿真实路径走动（绕建筑、走门、贴主路）
- **49 个动画精灵** —— 营火 / 瀑布 / 风车 / 火花等 spritesheet 动画
- **头顶对话气泡** —— agent 说话时头顶冒气泡，~5s 后自动淡出
- **16 NPC 程序化渲染** —— 简笔小人按 MBTI 维度派色（E 暖 / I 冷，S 饱 / N 淡，T 暗 / F 亮）

## 🏗️ 架构

![架构图](docs/images/architecture.png)

*浏览器端：UI 层（React）+ Pixi 渲染层（StaticMap + 16 NPC + 路径插值）；后端：town.tick 每 8s → 16 × Agent.decide() → LLM；REST `/api/state|events|meta` 由前端 1.5s/1.5s/10s 轮询*

## 🛠️ 技术栈

- **后端**：Python + FastAPI + 后台 tick 线程
- **LLM**：兼容 OpenAI Chat Completions 接口（两个预设 provider，可在 `config.py` 切换）
- **前端**：Vite + React 18 + Pixi.js 8 + pixi-viewport 6 + Tailwind 3 + TypeScript

## 📁 项目结构

```
├── config.py            # LLM 配置 + 小镇运行参数
├── llm_client.py        # 封装 chat / chat_json（兼容 OpenAI Chat Completions 接口）
├── mbti_profiles.py     # 16 份 MBTI 性格画像
├── agent.py             # Agent 类：感知、决策、对话、记忆
├── town.py              # 小镇世界：地点、tick 调度、事件日志
├── grid.py              # 64×48 栅格 + A* 寻路 + b64 碰撞位图
├── server.py            # FastAPI 后端 + CORS + SPA fallback
├── web/                 # 新前端（Vite + React + Pixi.js）
│   ├── src/pixi/        # StaticMap / PlayerSprite / World
│   ├── src/components/  # TopBar / GameStage / PlayerDetails / EventStream
│   ├── src/data/gentle.ts  # ai-town 地图数据（bgtiles / objmap / animatedSprites）
│   └── public/assets/   # gentle-obj.png + spritesheets/
├── frontend-legacy/     # 旧 SVG+Phaser 前端（保留作回滚备份）
├── docs/images/         # README 用的示意图
├── scripts/
│   └── gen_doc_images.py  # 重新生成 README 插图
├── requirements.txt
└── .env.example         # API key 模板（兼容 OpenAI Chat Completions）
```

## 🚀 快速开始

### 1. 安装依赖

```bash
pip install -r requirements.txt
npm --prefix web install
```

### 2. 配置 API key

复制 `.env.example` 为 `.env`，在 `.env` 中填入你的 provider / API key：

```env
LLM_PROVIDER=
DEEPSEEK_API_KEY=sk-你���key
DEEPSEEK_MODEL=
```

要切换到其他 OpenAI 兼容的 LLM，把 `LLM_PROVIDER=` 改成其他已配置的 provider（参见 `config.py`）。

### 3. 启动

**生产方式**（前端走 Vite 构建产物）：

```bash
npm --prefix web run build
python server.py
```

浏览器打开 <http://127.0.0.1:8000/>

**开发方式**（Vite HMR 热更新）：

```bash
# 终端 1
python server.py

# 终端 2
npm --prefix web run dev
```

浏览器打开 <http://127.0.0.1:5173/> —— Vite 自动代理 `/api` 到 8000。

> 默认每 8 秒推进一个时间步（可在 `config.py` 的 `TICK_INTERVAL` 调整）。

## 🔧 配置说明

`config.py` 里可调：

| 参数 | 含义 | 默认 |
|------|------|------|
| `TICK_INTERVAL` | 每个时间步间隔（秒） | 8 |
| `MEMORY_LIMIT` | 每个 agent 保留的记忆条数 | 20 |
| `EVENT_LOG_LIMIT` | 全局事件日志上限 | 200 |
| `TEMPERATURE` | LLM 采样温度 | 0.9 |

## 📌 说明

- V1 采用**简化版记忆**（近期事件 FIFO），未来可升级为完整的记忆流（重要性评分 + 检索 + 反思）。
- agent 之间的对话完全由 LLM 即时生成，每次运行结果都不同。

## 🆕 更新日志

### 2026-06-24 — 前端整栈迁移至 [a16z-infra/ai-town](https://github.com/a16z-infra/ai-town) 风格

> 迁移来源：[**a16z-infra/ai-town**](https://github.com/a16z-infra/ai-town) （a16z 开源的"AI 小镇"参考实现，Convex + React + Pixi.js）

#### 目标

把上一版"自绘 SVG + Phaser 简笔小人"的前端，整套替换成 **ai-town 风格的 React + Pixi.js**，并把地图换成 ai-town 自己的 `gentle-obj.png` 美术资源。**后端 Python 契约完全不变** —— `/api/state|events|meta` 三个端点的 JSON 字段保持原样，数据层仍走轮询，不引入 Convex。

#### 做了什么

**地图对照：旧自绘 vs ai-town 美术**

![地图对照](docs/images/map-compare.png)

左：旧版本——程序化绘制的色块 + emoji 标签；右：新版本——直接用 ai-town `gentle-obj.png`（1440×1024 / 32px tile）+ 49 个动画精灵。

**A\* 寻路示意**

![A* 寻路](docs/images/astar-path.png)

64×48 栅格上的 A\* 路径。b64 编码的碰撞位图直接来自 ai-town `data/gentle.js` 的 `objmap` 合并两层（3072 个 tile，0 mismatch）。

#### 怎么做的

1. **从 ai-town 拿素材 + 地图数据**
   - 克隆 `a16z-infra/ai-town`，取 `public/assets/gentle-obj.png`（1440×1024 / 32px tile / 32×45 个 tile）和 5 套动画 spritesheet（campfire / gentlesparkle / gentlewaterfall / windmill / gentlesplash），全部复制到 `web/public/assets/`。
   - 复制 `data/gentle.js`（含 `bgtiles`/`objmap`/`animatedSprites` 三个核心数据），改名为 `web/src/data/gentle.ts`，把 `tilesetpath` 改成本地路径。

2. **栅格从 24×14/36px 改成 64×48/32px，与 ai-town 对齐**
   - `grid.py` 整体重写：`is_walkable()` 读 b64 编码的 3072 位碰撞位图；A\* 寻路重写；为了不改 `agent.py`，额外加了 `path_for` / `grid_to_screen` / `ROOM_CENTERS` 三个 shim。
   - `town.py` 6 个 `LOCATIONS` 坐标换到 ai-town 地图的实际可走开阔区（cafe=左、library=右上、plaza=中、park=左下、gym=右下、home=南中）。

3. **前端完全照搬 `PixiStaticMap.tsx` 的实现**
   - `web/src/pixi/StaticMap.ts` —— 把 `gentle-obj.png` 切成 32px 子纹理，按 `bgtiles + objectTiles` 二维数组在 `(x*32, y*32)` 处 blit 精灵；加载 49 个 `animatedSprites`（营火 / 瀑布 / 风车等）逐帧切换。
   - `web/src/pixi/PlayerSprite.ts` —— 16 NPC 用"圆头 + MBTI 配色矩形 + 字母"程序化绘制，MBTI 配色按 4 字母维度派色（E 暖 / I 冷 等），头顶气泡用 PIXI Graphics 画圆角矩形 + 三角尖角。
   - `web/src/pixi/World.ts` —— `pixi.js@8` 的 `Application` + `pixi-viewport@6`（PIXI 8 ���套版本），Viewport 拖拽 / 滚轮缩放 / 钉住屏幕；每帧用 `server_time` + `path_started_at` + `path_duration_ms` 算插值位置。

4. **React UI 层**
   - `web/src/App.tsx` 顶层布局：左侧 Pixi 画布、右侧详情面板 + 事件流。
   - `web/src/components/{TopBar,GameStage,PlayerDetails,EventStream}.tsx` 4 个组件。
   - `web/src/hooks/usePolling.ts` 1.5s 轮询 `/api/state` 和 `/api/events`，10s 轮询 `/api/meta`。

5. **栈与依赖**
   - `pixi.js@8.19` + `pixi-viewport@6.0`（v6 专门支持 PIXI 8）+ `react@18` + `vite@5` + `tailwindcss@3` + TypeScript。
   - **踩过的坑**：PIXI 8 移除了 `app.view`，canvas 要等 `await app.init()` 之后才存在；`lineStyle` 改成 `setStrokeStyle`；`drawCircle/drawRect` 改成链式 `.circle().fill()`；`Container` 直接 `addChild(pixiSprite)` 用 ticker 手动切帧。

6. **server.py 适配**
   - 加 CORS 允许 Vite 5173。
   - 改成"先注册 `/api/*` 具体路由，再注册 `/{full_path:path}` SPA fallback"——否则 fallback 会先吃掉 `api/state`。
   - SPA fallback 优先尝试 `web/dist/<path>` 静态文件，找不到再返回 `index.html`，三级回退：`web/dist` → `frontend-legacy` → 404。

#### 改动清单

| 类别 | 文件 |
|------|------|
| 旧前端备份 | `frontend/` → `frontend-legacy/` |
| 新前端（38 个文件） | `web/`（Vite + React + Pixi.js + Tailwind 完整工程） |
| 后端栅格 | `grid.py`（24×14 → 64×48，新增 b64 碰撞位图、A*、shim） |
| 后端地点 | `town.py`（6 个 LOCATIONS 改到 ai-town 地图开阔区） |
| 后端服务 | `server.py`（CORS、SPA fallback） |
| 后端 Agent | `agent.py`（无改动，靠 shim 兼容） |
| 文档图 | `docs/images/*.png`（架构 / 地图对照 / A\* / 渲染预览 4 张） |
| 生成脚本 | `scripts/gen_doc_images.py`（PIL 程序化生成，可重跑） |
| 清理 | 删除 `mock_server.py` / `.aitown-ref/` / `.aitown-tmp/` / `server.log` / `__pycache__/`；清理 `web/public/` 未引用的 ai-town 杂项 |
| Git | `.gitignore` 补 `web/node_modules/` / `web/dist/` / `.aitown-tmp/` / `.aitown-ref/` |

### 2026-06 — 前端斯坦福小镇式升级（旧版，已被本次替换）

后端零改动，所有升级都在旧 `frontend/`：栅格地图 + A\* 寻路、真实走路动画、头顶对话气泡、宫崎骏手绘地图氛围、时间灯光等。代码现保留在 `frontend-legacy/`。

---

参考：[a16z-infra/ai-town](https://github.com/a16z-infra/ai-town) · [Generative Agents 论文](https://arxiv.org/abs/2304.03442)