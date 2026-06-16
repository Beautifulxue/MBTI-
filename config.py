"""全局配置：LLM 提供商、模型参数、小镇运行参数。"""
import os
from dotenv import load_dotenv

load_dotenv()

# ---------- LLM 配置 ----------
PROVIDER = os.getenv("LLM_PROVIDER", "deepseek").lower()

_PROVIDERS = {
    "deepseek": {
        "api_key": os.getenv("DEEPSEEK_API_KEY", ""),
        "base_url": os.getenv("DEEPSEEK_BASE_URL", "https://api.deepseek.com/v1"),
        "model": os.getenv("DEEPSEEK_MODEL", "deepseek-chat"),
    },
    "qwen": {
        "api_key": os.getenv("QWEN_API_KEY", ""),
        "base_url": os.getenv("QWEN_BASE_URL", "https://dashscope.aliyuncs.com/compatible-mode/v1"),
        "model": os.getenv("QWEN_MODEL", "qwen-plus"),
    },
}

_cfg = _PROVIDERS.get(PROVIDER, _PROVIDERS["deepseek"])
API_KEY = _cfg["api_key"]
BASE_URL = _cfg["base_url"]
MODEL = _cfg["model"]

# LLM 采样参数
TEMPERATURE = 0.9
MAX_TOKENS = 400
REQUEST_TIMEOUT = 60  # 秒
MAX_RETRIES = 2

# ---------- 小镇运行参数 ----------
TICK_INTERVAL = 8        # 每个 tick 之间的间隔（秒），前端会感知到节奏
MEMORY_LIMIT = 20        # 每个 agent 保留最近多少条记忆
EVENT_LOG_LIMIT = 200    # 全局事件日志保留多少条
AGENT_COUNT = 16         # 智能体数量（覆盖 16 种 MBTI）
