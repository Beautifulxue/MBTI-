# 🏘️ MBTI 小镇

一个类似[斯坦福小镇（Generative Agents）](https://arxiv.org/abs/2304.03442)的模拟项目：**16 个具备不同 MBTI 性格的智能体**在一个小镇里自主生活、移动、对话，并用 LLM 驱动它们的决策。前端用 SVG 地图实时可视化小镇动态。

![MBTI 小镇](frontend/) 

## ✨ 特性

- **16 种 MBTI 全覆盖** —— 每种类型都有独立的性格画像、说话风格、偏好地点
- **LLM 驱动决策** —— 每个时间步让大模型决定 agent 下一步：移动 / 说话 / 做事
- **性格化对话** —— agent 之间对话会体现各自 MBTI 的语气和价值观
- **简单记忆系统** —— agent 记住近期经历，作为后续决策上下文（V1 简化版）
- **可视化地图** —— SVG 小镇地图，agent 带颜色和 MBTI 标签，点击看详情、右侧事件流滚动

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

## 📄 License

MIT
