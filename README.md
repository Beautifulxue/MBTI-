# 🏘️ MBTI 小镇
代码由AI生成(目前在学习中)
一个类似[斯坦福小镇（Generative Agents）](https://arxiv.org/abs/2304.03442)的模拟项目：**16 个具备不同 MBTI 性格的智能体**在一个小镇里自主生活、移动、对话，并用 LLM 驱动它们的决策。前端用 SVG 地图实时可视化小镇动态。

![MBTI 小镇](frontend/) 

## ✨ 特性

- **16 种 MBTI 全覆盖** —— 每种类型都有独立的性格画像、说话风格、偏好地点
- **LLM 驱动决策** —— 每个时间步让大模型决定 agent 下一步：移动 / 说话 / 做事
- **性格化对话** —— agent 之间对话会体现各自 MBTI 的语气和价值观
- **简单记忆系统** —— agent 记住近期经历，作为后续决策上下文（V1 简化版）
- **可视化地图** —— SVG 小镇地图，agent 带颜色和 MBTI 标签，点击看详情、右侧事件流滚动
- **栅格 + A\* 寻路** —— agent 沿真实路径走动（绕建筑、走门、贴主路），不再直线传送
- **头顶对话气泡** —— agent 说话时头顶冒气泡，所见即所听
- **时间灯光** —— 白天 → 黄昏 → 夜晚，色温随时间步缓慢变化

## 🛠️ 技术栈

- **后端**：Python + FastAPI + 后台 tick 线程
- **LLM**：DeepSeek / 通义千问（均兼容 OpenAI 接口，可切换）
- **前端**：原生 HTML/JS + SVG（无构建工具）

## 📁 项目结构

```
├── config.py            # LLM 配置 + 小镇运行参数
├── llm_client.py        # DeepSeek/通义 调用封装（chat / chat_json）
├── mbti_profiles.py     # 16 份 MBTI 性格画像
├── agent.py             # Agent 类：感知、决策、对话、记忆
├── town.py              # 小镇世界：地点、tick 调度、事件日志
├── server.py            # FastAPI 后端 + 后台推进
├── frontend/            # HTML/JS/CSS 地图与事件流
│   ├── grid.js          # 栅格地图 + A* 寻路（走路路径）
│   ├── app.js           # 渲染、走路动画、头顶气泡、时间灯光
│   ├── index.html
│   └── style.css
├── requirements.txt
└── .env.example         # API key 模板
```

## 🚀 快速开始

### 1. 安装依赖

```bash
pip install -r requirements.txt
```

### 2. 配置 API key

复制模板并填入你的 key：

```bash
cp .env.example .env
```

编辑 `.env`，默认用 DeepSeek（也可切到通义千问）：

```
LLM_PROVIDER=deepseek
DEEPSEEK_API_KEY=sk-你的key
DEEPSEEK_MODEL=deepseek-chat
```

### 3. 启动

```bash
python -m uvicorn server:app --host 127.0.0.1 --port 8000
```

浏览器打开 <http://127.0.0.1:8000/> —— 你会看到 16 个居民在地图上活动，右侧事件流实时滚动他们的对话和行动。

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

### 2026-06 — 前端斯坦福小镇式升级

后端 **零改动**（`agent.py` / `town.py` / `server.py` / `config.py` 未变），所有升级都在 `frontend/`：

**🗺️ 栅格地图 + A\* 寻路（`frontend/grid.js`，新增）**
- 把 1000×600 的 SVG 地图切成 **24×14 格子**（每格 36px），每格标注为 `墙 / 主路 / 房间 / 门`。
- agent 不再在两个地点之间"直线传送"，而是沿 **A\* 寻路**算出的真实路径一格一格走过去，会绕开建筑、走门、贴主路。
- 房间有独立的中心格（`ROOM_CENTERS`），同地点多人沿圆弧散开站立。

**🚶 真实走路动画**
- 用 `requestAnimationFrame` 60fps 主循环驱动 `walkStates`，按累计段长在路径上做线性插值。
- 走路时小人脚下"碎步抖"（`walkBob`）+ 双手前后摆动（`armSwingL/R`）+ 朝向自动对齐移动方向。
- 移动结束后小人停在目标房间中心，多人自动围成圆弧。

**💬 头顶对话气泡（`#speechBubbles` 新图层）**
- agent 说话时**头顶冒出圆角气泡**（米白底、深棕描边、三角小尾巴），内容实时显示，~6.5s 后淡出。
- 同一 agent 5s 内再次说话 → **替换**气泡内容，不堆叠。
- 被点名对象头顶短暂高亮（描边 + 放大）2s。
- 气泡跟随 agent 移动，永远渲染在所有小人之上。

**🏘️ 地图氛围更丰富（宫崎骏手绘暖色风保留）**
- 广场加**喷泉**（水柱 + 水花）+ 4 盏路灯 + 2 张长椅。
- 咖啡馆加露天桌椅 + 雨篷；公园加长椅、围栏、邮箱；图书馆加台阶 + 路灯；健身房加哑铃架 + 招牌；家加烟囱（动画烟雾）+ 围栏 + 小花园。
- 地图四角加灌木丛、池塘（带波纹和鹅卵石）、旋转风车；天空加第三层远山 + 第 4 朵云。

**🌅 时间灯光**
- 根据 `town.time` 缓慢切换色温：白天（t<30）→ 黄昏暖黄（30–60）→ 暖橙夜晚（>60）。
- 通过 SVG `filter: sepia` + 半透明覆盖层（`mix-blend-mode: multiply`）实现，1.5s 平滑过渡。

**🧩 其它**
- 拖尾轨迹、关系连线（朋友绿/反感红）、详情面板雷达图、右侧事件流气泡 —— 全部保留。


## 🆕 更新日志

### 2026-06-24 — 前端整栈迁移至 [a16z-infra/ai-town](https://github.com/a16z-infra/ai-town) 风格

> 迁移来源：[**a16z-infra/ai-town**](https://github.com/a16z-infra/ai-town) （a16z 开源的"AI 小镇"参考实现，Convex + React + Pixi.js）

#### 目标

把上一版"自绘 SVG + Phaser 简笔小人"的前端，整套替换成 **ai-town 风格的 React + Pixi.js**，并把地图换成 ai-town 自己的 `gentle-obj.png` 美术资源。**后端 Python 契约完全不变** —— `/api/state|events|meta` 三个端点的 JSON 字段保持原样，数据层仍走轮询，不引入 Convex。

#### 怎么做

1. **从 ai-town 拿素材 + 地图数据**
   - 克隆 `a16z-infra/ai-town`，取 `public/assets/gentle-obj.png`（1440×1024 / 32px tile / 32×45 个 tile）和 5 套动画 spritesheet（campfire / gentlesparkle / gentlewaterfall / windmill / gentlesplash），全部复制到 `web/public/assets/`。
   - 复制 `data/gentle.js`（含 `bgtiles`/`objmap`/`animatedSprites` 三个核心数据），改名为 `web/src/data/gentle.ts`，把 `tilesetpath` 改成本地路径。

2. **栅格从 24×14/36px 改成 64×48/32px，与 ai-town 对齐**
   - `grid.py` 整体重写：`is_walkable()` 读 b64 编码的 3072 位碰撞位图（数据来自 `gentle.js` 的 `objmap` 合并两层，0/3072 mismatch）；A\* 寻路重写；为了不改 `agent.py`，额外加了 `path_for` / `grid_to_screen` / `ROOM_CENTERS` 三个 shim。
   - `town.py` 6 个 `LOCATIONS` 坐标换到 ai-town 地图的实际可走开阔区（cafe=左、library=右上、plaza=中、park=左下、gym=右下、home=南中）。

3. **前端完全照搬 `PixiStaticMap.tsx` 的实现**
   - `web/src/pixi/StaticMap.ts` —— 把 `gentle-obj.png` 切成 32px 子纹理，按 `bgtiles + objectTiles` 二维数组在 `(x*32, y*32)` 处 blit 精灵；加载 49 个 `animatedSprites`（营火 / 瀑布 / 风车等）逐帧切换。
   - `web/src/pixi/PlayerSprite.ts` —— 16 NPC 用"圆头 + MBTI 配色矩形 + 字母"程序化绘制，MBTI 配色按 4 字母维度派色（E 暖 / I 冷 等），头顶气泡用 PIXI Graphics 画圆角矩形 + 三角尖角。
   - `web/src/pixi/World.ts` —— `pixi.js@8` 的 `Application` + `pixi-viewport@6`（PIXI 8 配套版本），Viewport 拖拽 / 滚轮缩放 / 钉住屏幕；每帧用 `server_time` + `path_started_at` + `path_duration_ms` 算插值位置。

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

#### 用法

```bash
# 生产
npm --prefix web run build
python server.py
# 打开 http://localhost:8000/

# 开发（Vite HMR + FastAPI）
python server.py                 # 一个终端
npm --prefix web run dev         # 另一个终端，Vite 自动代理 /api 到 8000
# 打开 http://localhost:5173/
```

#### 改动清单

| 类别 | 文件 |
|------|------|
| 旧前端备份 | `frontend/` → `frontend-legacy/` |
| 新前端（38 个文件） | `web/`（Vite + React + Pixi.js + Tailwind 完整工程） |
| 后端栅格 | `grid.py`（24×14 → 64×48，新增 b64 碰撞位图、A*、shim） |
| 后端地点 | `town.py`（6 个 LOCATIONS 改到 ai-town 地图开阔区） |
| 后端服务 | `server.py`（CORS、SPA fallback） |
| 后端 Agent | `agent.py`（无改动，靠 shim 兼容） |
| 清理 | 删除 `mock_server.py` / `.aitown-ref/` / `.aitown-tmp/` / `server.log` / `__pycache__/`；清理 `web/public/` 未引用的 ai-town 杂项 |
| Git | `.gitignore` 补 `web/node_modules/` / `web/dist/` / `.aitown-tmp/` / `.aitown-ref/` |


