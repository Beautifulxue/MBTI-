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


