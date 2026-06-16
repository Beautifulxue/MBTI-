"""LLM 客户端：统一封装 DeepSeek / 通义千问（均兼容 OpenAI Chat Completions）。"""
import json
import logging
from typing import Optional

from openai import OpenAI

import config

logger = logging.getLogger("mbti_town.llm")

_client = OpenAI(api_key=config.API_KEY, base_url=config.BASE_URL,
                 timeout=config.REQUEST_TIMEOUT, max_retries=config.MAX_RETRIES)


def chat(system: str, user: str, *, temperature: Optional[float] = None) -> str:
    """同步调用 LLM，返回纯文本回复。

    Args:
        system: 系统提示词（人设/性格/记忆上下文）。
        user: 用户消息（当前情境）。
        temperature: 覆盖默认温度。
    """
    try:
        resp = _client.chat.completions.create(
            model=config.MODEL,
            messages=[
                {"role": "system", "content": system},
                {"role": "user", "content": user},
            ],
            temperature=config.TEMPERATURE if temperature is None else temperature,
            max_tokens=config.MAX_TOKENS,
        )
        return (resp.choices[0].message.content or "").strip()
    except Exception as e:  # noqa: BLE001 - 网络/API 异常统一降级
        logger.warning("LLM 调用失败: %s", e)
        return ""


def chat_json(system: str, user: str, *, temperature: Optional[float] = None) -> dict:
    """调用 LLM 并期望返回 JSON 对象。失败/解析失败时返回 {}。"""
    raw = chat(system, user, temperature=temperature)
    if not raw:
        return {}
    # 兼容模型偶尔用 ```json ... ``` 包裹的情况
    text = raw.strip()
    if text.startswith("```"):
        text = text.split("```", 2)
        # text 形如 ['', 'json\n{...}', ''] 或 ['', '{...}', '...']
        if len(text) >= 2:
            inner = text[1]
            if inner.lower().startswith("json"):
                inner = inner[4:]
            text = inner.strip()
    try:
        return json.loads(text)
    except json.JSONDecodeError:
        # 退而求其次：抽取第一个 {...}
        start, end = text.find("{"), text.rfind("}")
        if start != -1 and end != -1 and end > start:
            try:
                return json.loads(text[start:end + 1])
            except json.JSONDecodeError:
                pass
        logger.warning("无法解析为 JSON: %s", raw[:200])
        return {}
