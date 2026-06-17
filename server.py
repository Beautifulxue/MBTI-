"""FastAPI 后端：提供小镇状态接口，并在后台线程定时推进 tick。

启动：uvicorn server:app --host 0.0.0.0 --port 8000 --reload
前端打开 http://localhost:8000/ 即可（静态托管 frontend/）。
"""
from __future__ import annotations

import logging
import threading
import time
from pathlib import Path

from fastapi import FastAPI, HTTPException
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles

import config
from town import get_town

logging.basicConfig(level=logging.INFO, format="%(asctime)s [%(levelname)s] %(name)s: %(message)s")
logger = logging.getLogger("mbti_town.server")

app = FastAPI(title="MBTI 小镇")

FRONTEND_DIR = Path(__file__).parent / "frontend"
app.mount("/static", StaticFiles(directory=FRONTEND_DIR), name="static")


@app.get("/")
def index():
    return FileResponse(FRONTEND_DIR / "index.html")


@app.get("/api/state")
def state():
    return get_town().snapshot()


@app.get("/api/events")
def events(n: int = 30):
    return get_town().recent_events(n)


@app.get("/api/agent/{agent_id}")
def agent_detail(agent_id: int):
    town = get_town()
    for a in town.agents:
        if a.id == agent_id:
            return a.to_dict(town)
    raise HTTPException(status_code=404, detail="agent not found")


@app.get("/api/meta")
def meta():
    return {
        "provider": config.PROVIDER,
        "model": config.MODEL,
        "tick_interval": config.TICK_INTERVAL,
        "agent_count": config.AGENT_COUNT,
    }


# ---------- 后台推进线程 ----------
_stop = threading.Event()


def _tick_loop():
    town = get_town()
    logger.info("小镇启动，provider=%s model=%s", config.PROVIDER, config.MODEL)
    # 启动时先跑一个 tick，避免前端上来一片空白
    try:
        town.tick()
    except Exception as e:  # noqa: BLE001
        logger.error("初始 tick 失败: %s", e)
    while not _stop.is_set():
        # 用 Event.wait 代替 time.sleep，便于快速停止
        if _stop.wait(config.TICK_INTERVAL):
            break
        try:
            town.tick()
            logger.info("tick 完成，t=%d", town.time)
        except Exception as e:  # noqa: BLE001
            logger.error("tick 失败: %s", e)


@app.on_event("startup")
def _startup():
    t = threading.Thread(target=_tick_loop, daemon=True, name="town-tick")
    t.start()


@app.on_event("shutdown")
def _shutdown():
    _stop.set()


if __name__ == "__main__":
    import uvicorn
    uvicorn.run("server:app", host="0.0.0.0", port=8000, reload=False)
