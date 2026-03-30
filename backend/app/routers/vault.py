"""Vault items CRUD router."""

from typing import Optional
from uuid import UUID

from fastapi import APIRouter, HTTPException

from app.db import execute, fetch, fetchrow
from app.models import VaultItem, VaultItemCreate, VaultItemUpdate, row_to_vault_item

router = APIRouter(prefix="/api/vault", tags=["vault"])


@router.get("", response_model=list[VaultItem])
async def list_vault(include_archived: Optional[bool] = None):
    """List vault items. Non-archived by default."""
    if include_archived:
        rows = await fetch("SELECT * FROM vault_items ORDER BY created_at LIMIT 200")
    else:
        rows = await fetch(
            "SELECT * FROM vault_items WHERE archived = false ORDER BY created_at LIMIT 200"
        )
    return [row_to_vault_item(r) for r in rows]


@router.post("", response_model=VaultItem, status_code=201)
async def create_vault_item(body: VaultItemCreate):
    """Create a new vault item."""
    row = await fetchrow(
        """
        INSERT INTO vault_items (id, category, title, body, importance, archived, created_at, updated_at)
        VALUES (gen_random_uuid(), $1, $2, $3, $4, false, NOW(), NOW())
        RETURNING *
        """,
        body.category,
        body.title,
        body.body,
        body.importance or "normal",
    )
    return row_to_vault_item(row)


@router.put("/{item_id}", response_model=VaultItem)
async def update_vault_item(item_id: UUID, body: VaultItemUpdate):
    """Partial update of a vault item."""
    existing = await fetchrow(
        "SELECT * FROM vault_items WHERE id = $1", item_id
    )
    if not existing:
        raise HTTPException(status_code=404, detail="Vault item not found")

    updates = body.model_dump(exclude_unset=True)
    if not updates:
        return row_to_vault_item(existing)

    ALLOWED_COLUMNS = {"category", "title", "body", "importance", "archived"}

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
    values.append(item_id)

    query = f"""
        UPDATE vault_items
        SET {', '.join(set_clauses)}
        WHERE id = ${idx}
        RETURNING *
    """
    row = await fetchrow(query, *values)
    return row_to_vault_item(row)


@router.delete("/{item_id}")
async def delete_vault_item(item_id: UUID):
    """Soft delete — sets archived=true."""
    existing = await fetchrow(
        "SELECT * FROM vault_items WHERE id = $1", item_id
    )
    if not existing:
        raise HTTPException(status_code=404, detail="Vault item not found")

    await execute(
        "UPDATE vault_items SET archived = true, updated_at = NOW() WHERE id = $1",
        item_id,
    )
    return {"ok": True}
