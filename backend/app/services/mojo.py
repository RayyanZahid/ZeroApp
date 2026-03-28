"""Mojo state loader and reset service."""

from app.db import execute, fetch, fetchval
from app.models import (
    MojoState,
    row_to_recommendation,
    row_to_state_change,
    row_to_state_entry,
    row_to_vault_item,
)
from app.services.seed import seed_defaults


async def load_mojo_state() -> MojoState:
    """Load the full Mojo state from all four tables plus session metadata."""
    vault_rows = await fetch(
        "SELECT * FROM vault_items WHERE archived = false ORDER BY created_at"
    )
    state_rows = await fetch("SELECT * FROM state_entries ORDER BY updated_at")
    change_rows = await fetch(
        "SELECT * FROM state_changes ORDER BY created_at DESC"
    )
    rec_rows = await fetch("SELECT * FROM recommendations ORDER BY created_at")

    last_session_at = await fetchval("SELECT MAX(started_at) FROM sessions")

    return MojoState(
        vault=[row_to_vault_item(r) for r in vault_rows],
        state=[row_to_state_entry(r) for r in state_rows],
        changes=[row_to_state_change(r) for r in change_rows],
        recommendations=[row_to_recommendation(r) for r in rec_rows],
        lastSessionAt=last_session_at.isoformat() if last_session_at else None,
    )


async def reset_mojo() -> MojoState:
    """Truncate all data tables, re-seed defaults, and return fresh state."""
    await execute(
        "TRUNCATE vault_items, state_entries, state_changes, recommendations CASCADE"
    )
    await seed_defaults()
    return await load_mojo_state()
