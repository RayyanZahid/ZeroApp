"""Recommendations router — list and review."""

from typing import Optional
from uuid import UUID

from fastapi import APIRouter, HTTPException

from app.db import fetch, fetchrow
from app.models import Recommendation, RecommendationReview, row_to_recommendation

router = APIRouter(prefix="/api/recommendations", tags=["recommendations"])


@router.get("", response_model=list[Recommendation])
async def list_recommendations(status: Optional[str] = None):
    """List recommendations. Optional ?status=pending filters by status."""
    if status:
        rows = await fetch(
            "SELECT * FROM recommendations WHERE status = $1 ORDER BY created_at",
            status,
        )
    else:
        rows = await fetch(
            "SELECT * FROM recommendations ORDER BY created_at"
        )
    return [row_to_recommendation(r) for r in rows]


@router.patch("/{rec_id}", response_model=Recommendation)
async def review_recommendation(rec_id: UUID, body: RecommendationReview):
    """Update recommendation status (accepted / rejected / irrelevant)."""
    existing = await fetchrow(
        "SELECT * FROM recommendations WHERE id = $1", rec_id
    )
    if not existing:
        raise HTTPException(status_code=404, detail="Recommendation not found")

    row = await fetchrow(
        """
        UPDATE recommendations
        SET status = $1
        WHERE id = $2
        RETURNING *
        """,
        body.status,
        rec_id,
    )
    return row_to_recommendation(row)
