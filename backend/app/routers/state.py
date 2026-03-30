"""State entries CRUD router."""

from uuid import UUID

from fastapi import APIRouter, HTTPException

from app.db import execute, fetch, fetchrow
from app.models import StateEntry, StateEntryCreate, StateEntryUpdate, row_to_state_entry
from app.services.decay import run_decay_check

router = APIRouter(prefix="/api/state", tags=["state"])


@router.get("", response_model=list[StateEntry])
async def list_state():
    """List all state entries."""
    rows = await fetch("SELECT * FROM state_entries ORDER BY updated_at LIMIT 200")
    return [row_to_state_entry(r) for r in rows]


@router.post("", response_model=StateEntry, status_code=201)
async def create_state_entry(body: StateEntryCreate):
    """Create a new state entry."""
    row = await fetchrow(
        """
        INSERT INTO state_entries (id, category, title, detail, confidence, source, updated_at)
        VALUES (gen_random_uuid(), $1, $2, $3, $4, $5, NOW())
        RETURNING *
        """,
        body.category,
        body.title,
        body.detail,
        body.confidence or "medium",
        body.source or "user",
    )
    return row_to_state_entry(row)


@router.put("/{entry_id}", response_model=StateEntry)
async def update_state_entry(entry_id: UUID, body: StateEntryUpdate):
    """Partial update of a state entry."""
    existing = await fetchrow(
        "SELECT * FROM state_entries WHERE id = $1", entry_id
    )
    if not existing:
        raise HTTPException(status_code=404, detail="State entry not found")

    updates = body.model_dump(exclude_unset=True)
    if not updates:
        return row_to_state_entry(existing)

    ALLOWED_COLUMNS = {"category", "title", "detail", "confidence", "source"}

    set_clauses = []
    values = []
    idx = 1
    for col, val in updates.items():
        if col not in ALLOWED_COLUMNS:
            raise HTTPException(status_code=400, detail=f"Invalid field: {col}")
        set_clauses.append(f"{col} = ${idx}")
        values.append(val)
        idx += 1

    set_clauses.append(f"updated_at = NOW()")
    values.append(entry_id)

    query = f"""
        UPDATE state_entries
        SET {', '.join(set_clauses)}
        WHERE id = ${idx}
        RETURNING *
    """
    row = await fetchrow(query, *values)
    return row_to_state_entry(row)


@router.delete("/{entry_id}")
async def delete_state_entry(entry_id: UUID):
    """Hard delete a state entry."""
    existing = await fetchrow(
        "SELECT * FROM state_entries WHERE id = $1", entry_id
    )
    if not existing:
        raise HTTPException(status_code=404, detail="State entry not found")

    await execute("DELETE FROM state_entries WHERE id = $1", entry_id)
    return {"ok": True}


@router.get("/staleness")
async def staleness_report():
    """Run a fresh decay check and return the report."""
    report = await run_decay_check()
    return report
