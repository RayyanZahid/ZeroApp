"""FastAPI application — Enclivia backend (Phase 2)."""

import logging
import secrets
from contextlib import asynccontextmanager

from fastapi import FastAPI, Request
from fastapi.responses import JSONResponse

from app.config import get_settings
from app.db import close_pool, init_pool
from app.routers import changes, health, mojo, recommendations, sessions, state, vault
from app.services.seed import seed_defaults
from app.services.decay import run_decay_check
from app.services.openviking_service import close_openviking, init_openviking, sync_all

logger = logging.getLogger(__name__)


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Startup: init pool → apply schema → seed → OpenViking. Shutdown: OpenViking → close pool."""
    try:
        await init_pool()
        await seed_defaults()
    except Exception:
        logger.exception("Database connection failed — running without persistence")

    # Run confidence decay check
    try:
        decay_report = await run_decay_check()
        logger.info("Startup decay check: %s", decay_report)
    except Exception:
        logger.exception("Decay check failed on startup — continuing without it")

    # Initialize OpenViking and sync existing data
    try:
        await init_openviking()
        await sync_all()
    except Exception:
        logger.exception("OpenViking initialization failed — continuing without it")

    yield

    try:
        await close_openviking()
    except Exception:
        logger.exception("OpenViking shutdown error")
    try:
        await close_pool()
    except Exception:
        pass


app = FastAPI(
    title="Enclivia Backend",
    version="0.1.0",
    lifespan=lifespan,
    docs_url=None,
    redoc_url=None,
    openapi_url=None,
)

# ── Auth middleware ───────────────────────────────────────────────────────
EXEMPT_PATHS = {"/health", "/health/live", "/health/ready"}


@app.middleware("http")
async def api_key_middleware(request: Request, call_next):
    """Check X-API-Key header on all routes except health and docs."""
    if request.url.path in EXEMPT_PATHS:
        return await call_next(request)

    settings = get_settings()
    api_key = request.headers.get("X-API-Key")

    if not api_key or not secrets.compare_digest(api_key, settings.enclivia_api_key):
        return JSONResponse(
            status_code=401,
            content={"detail": "Missing or invalid API key"},
        )

    return await call_next(request)


# ── Routers ──────────────────────────────────────────────────────────────
app.include_router(health.router)
app.include_router(mojo.router)
app.include_router(vault.router)
app.include_router(state.router)
app.include_router(changes.router)
app.include_router(recommendations.router)
app.include_router(sessions.router)
