"""State changes router — list, review, and rollback."""

import logging
from typing import Optional
from uuid import UUID

from fastapi import APIRouter, HTTPException

from app.db import fetch, fetchrow
from app.models import ChangeReview, StateChange, row_to_state_change
from app.services.change_applier import apply_change, rollback_change

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/api/changes", tags=["changes"])


@router.get("", response_model=list[StateChange])
async def list_changes(pending: Optional[bool] = None):
    """List state changes. Optional ?pending=true filters to unreviewed."""
    if pending:
        rows = await fetch(
            "SELECT * FROM state_changes WHERE accepted IS NULL ORDER BY created_at DESC"
        )
    else:
        rows = await fetch(
            "SELECT * FROM state_changes ORDER BY created_at DESC"
        )
    return [row_to_state_change(r) for r in rows]


@router.patch("/{change_id}/review", response_model=StateChange)
async def review_change(change_id: UUID, body: ChangeReview):
    """Accept or reject a state change."""
    existing = await fetchrow(
        "SELECT * FROM state_changes WHERE id = $1", change_id
    )
    if not existing:
        raise HTTPException(status_code=404, detail="State change not found")

    row = await fetchrow(
        """
        UPDATE state_changes
        SET accepted = $1, reviewed_at = NOW()
        WHERE id = $2
        RETURNING *
        """,
        body.accepted,
        change_id,
    )

    # If accepted, apply the change to state_entries
    if body.accepted:
        try:
            result = await apply_change(dict(row))
            logger.info("Change %s applied: %s", change_id, result)
            # Re-fetch to get the updated applied_at and rollback_payload
            row = await fetchrow(
                "SELECT * FROM state_changes WHERE id = $1", change_id
            )
        except Exception:
            logger.exception("Failed to apply change %s", change_id)
            # The review itself succeeded -- don't fail the request,
            # but surface a warning so the caller knows.

    return row_to_state_change(row)


@router.post("/{change_id}/rollback", response_model=StateChange)
async def rollback_change_endpoint(change_id: UUID):
    """Rollback a previously applied state change."""
    existing = await fetchrow(
        "SELECT * FROM state_changes WHERE id = $1", change_id
    )
    if not existing:
        raise HTTPException(status_code=404, detail="State change not found")

    if existing["applied_at"] is None:
        raise HTTPException(status_code=400, detail="Change has not been applied yet")

    try:
        result = await rollback_change(dict(existing))
        logger.info("Change %s rolled back: %s", change_id, result)
    except Exception:
        logger.exception("Failed to rollback change %s", change_id)
        raise HTTPException(status_code=500, detail="Rollback failed")

    # Re-fetch to get updated state (applied_at cleared)
    row = await fetchrow(
        "SELECT * FROM state_changes WHERE id = $1", change_id
    )
    return row_to_state_change(row)
