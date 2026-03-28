"""Mojo aggregate state router."""

from fastapi import APIRouter

from app.models import MojoState
from app.services.mojo import load_mojo_state, reset_mojo

router = APIRouter(prefix="/api/mojo", tags=["mojo"])


@router.get("", response_model=MojoState)
async def get_mojo():
    """Return the full Mojo state (vault + state entries + changes + recommendations)."""
    return await load_mojo_state()


@router.post("/reset", response_model=MojoState)
async def post_reset():
    """Truncate all tables, re-seed defaults, and return fresh state."""
    return await reset_mojo()
