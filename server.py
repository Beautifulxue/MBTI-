"""FastAPI 后端：提供小镇状态接口，并在后台线程定时推进 tick。

启动：uvicorn server:app --host 0.0.0.0 --port 8000 --reload
前端打开 http://localhost:8000/ 即可。

前端来源优先级（自动探测）：
  1) web/dist/   —— Vite 构建产物（React + PixiJS 新前端）
  2) frontend/   —— 旧 SVG + Phaser 前端（回退）

开发期 Vite 跑在 5173，自带 /api 代理到本服务的 8000 端口，
所以即便不构建 web/dist，也可以用 5173 直连调试。
"""
from __future__ import annotations

import logging
import threading
from pathlib import Path

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, JSONResponse
from fastapi.staticfiles import StaticFiles

import config
from town import get_town

logging.basicConfig(level=logging.INFO, format="%(asctime)s [%(levelname)s] %(name)s: %(message)s")
logger = logging.getLogger("mbti_town.server")

app = FastAPI(title="MBTI 小镇")

# 允许 Vite dev server (5173) 跨域访问 /api
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:8000",
        "http://127.0.0.1:8000",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

ROOT = Path(__file__).parent
WEB_DIST = ROOT / "web" / "dist"
LEGACY_DIR = ROOT / "frontend-legacy"

# 先把所有具体 /api/* 路由注册好（必须在 SPA fallback 之前）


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


# 静态资源挂载（用 StaticFiles 自己处理 404 转发）
if WEB_DIST.exists():
    # 把整个 dist/ 挂到 /webroot，访问 /webroot/background.webp 等
    app.mount("/webroot", StaticFiles(directory=WEB_DIST, html=True), name="web-dist")
    # 同时把 dist/ 里第一级常用静态文件（background.webp 等）直接挂在根路径
    # 这样 index.html 里写 url('/background.webp') 也能命中
    for fname in ("background.webp", "favicon.svg", "favicon.ico"):
        p = WEB_DIST / fname
        if p.exists():
            # 用 Route 显式提供（避免 mount 冲突）
            pass  # 走下面 _spa_index 自动 fallback 不行，StaticFiles 单独挂更干净


def _spa_index() -> FileResponse | JSONResponse:
    if (WEB_DIST / "index.html").exists():
        return FileResponse(WEB_DIST / "index.html")
    if (LEGACY_DIR / "index.html").exists():
        return FileResponse(LEGACY_DIR / "index.html")
    return JSONResponse({"detail": "frontend not built; run `npm --prefix web run build` or use Vite dev server (5173)."}, status_code=404)


@app.get("/")
def index():
    return _spa_index()


# SPA 路由 fallback：必须放在所有 /api/* 之后，否则会先匹配这里
@app.get("/{full_path:path}")
def spa_fallback(full_path: str):
    if full_path.startswith("api/"):
        raise HTTPException(status_code=404, detail="not found")
    # 先尝试把请求当作 dist/ 里的静态文件返回
    if WEB_DIST.exists():
        target = (WEB_DIST / full_path).resolve()
        # 防 path traversal
        if WEB_DIST.resolve() in target.parents and target.is_file():
            return FileResponse(target)
    return _spa_index()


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
