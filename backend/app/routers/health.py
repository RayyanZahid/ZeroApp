"""Health check router — no auth required."""

import logging
import os

from fastapi import APIRouter
from fastapi.responses import JSONResponse

from app.db import fetchval

logger = logging.getLogger(__name__)

router = APIRouter(tags=["health"])


@router.get("/health")
async def health():
    """Basic health check. Tests Ghost Postgres connectivity."""
    try:
        await fetchval("SELECT 1")
        return {"status": "ok", "ghost": "connected"}
    except Exception:
        return {"status": "ok", "ghost": "disconnected"}


@router.get("/health/live")
async def liveness():
    """Liveness probe — process is alive."""
    return {"status": "ok"}


@router.get("/health/ready")
async def readiness():
    """Readiness probe — checks all downstream dependencies."""
    checks: dict[str, bool] = {}
    overall_ready = True

    # 1. Ghost Postgres
    try:
        result = await fetchval("SELECT 1")
        checks["postgres"] = result == 1
    except Exception:
        logger.warning("Readiness: Postgres check failed", exc_info=True)
        checks["postgres"] = False
        overall_ready = False

    # 2. OpenViking reachable
    try:
        from app.services.openviking_service import get_openviking

        client = get_openviking()
        # If get_openviking() didn't raise, the singleton is initialized
        checks["openviking"] = client is not None
    except Exception:
        # OpenViking is optional — don't fail readiness entirely
        logger.debug("Readiness: OpenViking not available")
        checks["openviking"] = False

    # 3. AWS Bedrock credentials present
    has_key = bool(os.environ.get("AWS_ACCESS_KEY_ID"))
    has_secret = bool(os.environ.get("AWS_SECRET_ACCESS_KEY"))
    checks["bedrock"] = has_key and has_secret

    status = "ready" if overall_ready else "degraded"
    status_code = 200 if overall_ready else 503

    return JSONResponse(
        status_code=status_code,
        content={"status": status, "checks": checks},
    )
