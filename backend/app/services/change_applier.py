"""
Change applier — materializes accepted state changes into state_entries.

When a state change is reviewed and accepted, this service applies the
corresponding operation (insert/update/delete) to the state_entries table.
It captures a rollback_payload before applying so changes can be undone.
"""

import json
import logging
from uuid import UUID

from app.db import execute, fetchrow

logger = logging.getLogger(__name__)

# Valid categories for state_entries (from schema.sql CHECK constraint)
VALID_CATEGORIES = {"priority", "project", "constraint", "assumption", "open-question", "preference"}
VALID_CONFIDENCE = {"high", "medium", "low"}
VALID_SOURCE = {"user", "inferred"}


def _parse_payload(payload) -> dict:
    """Normalise payload to a plain dict regardless of input type."""
    if payload is None:
        return {}
    if isinstance(payload, str):
        try:
            return json.loads(payload)
        except (json.JSONDecodeError, TypeError):
            return {}
    if isinstance(payload, dict):
        return payload
    # asyncpg may return a JSON string already decoded
    return dict(payload) if payload else {}


def _entry_to_dict(row) -> dict:
    """Convert a state_entries row to a plain dict for storage as rollback_payload."""
    return {
        "id": str(row["id"]),
        "category": row["category"],
        "title": row["title"],
        "detail": row["detail"],
        "confidence": row["confidence"],
        "source": row["source"],
    }


async def apply_change(change: dict) -> dict:
    """
    Apply a single accepted state change to the state_entries table.

    Captures rollback_payload before mutating, then stores it and sets
    applied_at on the state_changes row.

    Parameters
    ----------
    change : dict
        A row from state_changes with keys: id, change_type, entry_title,
        description, payload (JSONB, may be None), session_id.

    Returns
    -------
    dict  with keys ``action`` and ``entry_id`` (or ``message``).
    """
    change_id = change["id"]
    change_type = change["change_type"]
    entry_title = change["entry_title"]
    description = change.get("description", "")
    payload = _parse_payload(change.get("payload"))

    if change_type == "added":
        result, rollback = await _apply_add(entry_title, description, payload)
    elif change_type == "updated":
        result, rollback = await _apply_update(entry_title, description, payload)
    elif change_type == "removed":
        result, rollback = await _apply_remove(entry_title)
    else:
        logger.warning("Unknown change_type: %s", change_type)
        return {"action": "skipped", "message": f"Unknown change_type: {change_type}"}

    # Store rollback_payload and set applied_at
    if result.get("action") not in ("skipped",):
        await execute(
            """
            UPDATE state_changes
            SET applied_at = NOW(), rollback_payload = $1::jsonb
            WHERE id = $2
            """,
            json.dumps(rollback),
            change_id,
        )

    return result


async def _apply_add(entry_title: str, description: str, payload: dict) -> tuple[dict, dict]:
    """INSERT a new state_entry. Rollback = delete the new entry."""
    category = payload.get("category", "assumption")
    if category not in VALID_CATEGORIES:
        category = "assumption"

    confidence = payload.get("confidence", "medium")
    if confidence not in VALID_CONFIDENCE:
        confidence = "medium"

    source = payload.get("source", "inferred")
    if source not in VALID_SOURCE:
        source = "inferred"

    detail = payload.get("detail", description) or description

    row = await fetchrow(
        """
        INSERT INTO state_entries (category, title, detail, confidence, source)
        VALUES ($1, $2, $3, $4, $5)
        RETURNING id
        """,
        category,
        entry_title,
        detail,
        confidence,
        source,
    )
    entry_id = str(row["id"])
    logger.info("Applied add: created state_entry %s (%s)", entry_id, entry_title)

    rollback = {"action": "delete", "entry_id": entry_id}
    return {"action": "inserted", "entry_id": entry_id}, rollback


async def _apply_update(entry_title: str, description: str, payload: dict) -> tuple[dict, dict]:
    """UPDATE an existing state_entry matched by title (case-insensitive)."""
    existing = await fetchrow(
        "SELECT * FROM state_entries WHERE title ILIKE $1 LIMIT 1",
        entry_title,
    )
    if not existing:
        # Fall back to insert if no match found
        logger.info("No existing entry for '%s', inserting instead", entry_title)
        return await _apply_add(entry_title, description, payload)

    entry_id = existing["id"]

    # Capture previous state for rollback before mutating
    rollback = {"action": "restore", **_entry_to_dict(existing)}

    # Build SET clause from payload fields, falling back to existing values
    category = payload.get("category", existing["category"])
    if category not in VALID_CATEGORIES:
        category = existing["category"]

    detail = payload.get("detail", description) or existing["detail"]

    confidence = payload.get("confidence", existing["confidence"])
    if confidence not in VALID_CONFIDENCE:
        confidence = existing["confidence"]

    source = payload.get("source", existing["source"])
    if source not in VALID_SOURCE:
        source = existing["source"]

    new_title = payload.get("title", entry_title)

    await execute(
        """
        UPDATE state_entries
        SET category = $1, title = $2, detail = $3, confidence = $4,
            source = $5, updated_at = NOW()
        WHERE id = $6
        """,
        category,
        new_title,
        detail,
        confidence,
        source,
        entry_id,
    )
    logger.info("Applied update: modified state_entry %s (%s)", entry_id, entry_title)
    return {"action": "updated", "entry_id": str(entry_id)}, rollback


async def _apply_remove(entry_title: str) -> tuple[dict, dict]:
    """DELETE an existing state_entry matched by title (case-insensitive)."""
    existing = await fetchrow(
        "SELECT * FROM state_entries WHERE title ILIKE $1 LIMIT 1",
        entry_title,
    )
    if not existing:
        logger.info("No existing entry for '%s' to remove, skipping", entry_title)
        return {"action": "skipped", "message": f"No entry found matching '{entry_title}'"}, {}

    entry_id = existing["id"]

    # Capture full state for rollback (re-insert on undo)
    rollback = {"action": "reinsert", **_entry_to_dict(existing)}

    await execute("DELETE FROM state_entries WHERE id = $1", entry_id)
    logger.info("Applied remove: deleted state_entry %s (%s)", entry_id, entry_title)
    return {"action": "deleted", "entry_id": str(entry_id)}, rollback


async def rollback_change(change: dict) -> dict:
    """
    Reverse a previously applied state change using its rollback_payload.

    Parameters
    ----------
    change : dict
        A row from state_changes that has applied_at set and rollback_payload populated.

    Returns
    -------
    dict  with keys ``action`` and optionally ``entry_id`` or ``message``.
    """
    change_id = change["id"]
    rollback = _parse_payload(change.get("rollback_payload"))

    if not rollback:
        logger.warning("No rollback_payload for change %s", change_id)
        return {"action": "skipped", "message": "No rollback payload available"}

    action = rollback.get("action")

    if action == "delete":
        # Undo an "added" change: delete the entry that was inserted
        entry_id = rollback.get("entry_id")
        if entry_id:
            await execute("DELETE FROM state_entries WHERE id = $1::uuid", entry_id)
            logger.info("Rollback: deleted state_entry %s", entry_id)
        result = {"action": "deleted", "entry_id": entry_id}

    elif action == "restore":
        # Undo an "updated" change: restore the previous field values
        entry_id = rollback.get("id")
        if not entry_id:
            return {"action": "skipped", "message": "Missing entry id in rollback payload"}

        existing = await fetchrow(
            "SELECT id FROM state_entries WHERE id = $1::uuid", entry_id
        )
        if existing:
            await execute(
                """
                UPDATE state_entries
                SET category = $1, title = $2, detail = $3, confidence = $4,
                    source = $5, updated_at = NOW()
                WHERE id = $6::uuid
                """,
                rollback["category"],
                rollback["title"],
                rollback["detail"],
                rollback["confidence"],
                rollback["source"],
                entry_id,
            )
            logger.info("Rollback: restored state_entry %s", entry_id)
        else:
            # Entry was deleted externally; re-insert it
            await execute(
                """
                INSERT INTO state_entries (id, category, title, detail, confidence, source)
                VALUES ($1::uuid, $2, $3, $4, $5, $6)
                """,
                entry_id,
                rollback["category"],
                rollback["title"],
                rollback["detail"],
                rollback["confidence"],
                rollback["source"],
            )
            logger.info("Rollback: re-inserted state_entry %s (was missing)", entry_id)
        result = {"action": "restored", "entry_id": entry_id}

    elif action == "reinsert":
        # Undo a "removed" change: re-insert the deleted entry
        entry_id = rollback.get("id")
        if not entry_id:
            return {"action": "skipped", "message": "Missing entry id in rollback payload"}

        await execute(
            """
            INSERT INTO state_entries (id, category, title, detail, confidence, source)
            VALUES ($1::uuid, $2, $3, $4, $5, $6)
            ON CONFLICT (id) DO NOTHING
            """,
            entry_id,
            rollback["category"],
            rollback["title"],
            rollback["detail"],
            rollback["confidence"],
            rollback["source"],
        )
        logger.info("Rollback: re-inserted state_entry %s", entry_id)
        result = {"action": "reinserted", "entry_id": entry_id}

    else:
        logger.warning("Unknown rollback action '%s' for change %s", action, change_id)
        return {"action": "skipped", "message": f"Unknown rollback action: {action}"}

    # Clear applied_at on the change row
    await execute(
        """
        UPDATE state_changes
        SET applied_at = NULL
        WHERE id = $1
        """,
        change_id,
    )

    return result
