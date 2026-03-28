"""
State change extraction from LLM response text.

Parses explicit ```state-changes``` JSON blocks from the LLM output,
with a Haiku fallback for implicit state change detection.

Produces enriched payloads with category, detail, confidence, and source
so that change_applier can materialise state_entries without guessing.
"""

import json
import re
import logging
from app.services.claude_service import claude_json
from app.db import execute, fetchrow, fetchval

logger = logging.getLogger(__name__)

VALID_CATEGORIES = {"priority", "project", "constraint", "assumption", "open-question", "preference"}
VALID_CONFIDENCE = {"high", "medium", "low"}

_EXTRACTION_FORMAT = (
    "Return a JSON array of objects. Each object MUST have:\n"
    '  "type": "added" | "updated" | "removed",\n'
    '  "entry_title": "<short title>",\n'
    '  "description": "<one-line summary of the change>",\n'
    '  "category": one of priority | project | constraint | assumption | open-question | preference,\n'
    '  "detail": "<full text / reasoning behind this entry>",\n'
    '  "confidence": "high" | "medium" | "low"\n'
    "Return empty array [] if no state changes are warranted."
)


async def _fuzzy_match_entry(entry_title: str) -> dict | None:
    """Try to find an existing state_entry whose title matches *entry_title*.

    Uses a simple ILIKE substring match. Returns a dict with 'id' and 'title',
    or None if no match is found.
    """
    row = await fetchrow(
        "SELECT id, title FROM state_entries WHERE title ILIKE '%' || $1 || '%' LIMIT 1",
        entry_title,
    )
    if row:
        return {"id": str(row["id"]), "title": row["title"]}
    return None


def _normalise_change(change: dict) -> dict:
    """Ensure category and confidence have valid values; add source."""
    category = change.get("category", "assumption")
    if category not in VALID_CATEGORIES:
        category = "assumption"
    change["category"] = category

    confidence = change.get("confidence", "medium")
    if confidence not in VALID_CONFIDENCE:
        confidence = "medium"
    change["confidence"] = confidence

    # All extraction-derived changes are inferred (user didn't type them)
    change.setdefault("source", "inferred")

    # Ensure detail falls back to description
    if not change.get("detail"):
        change["detail"] = change.get("description", "")

    return change


async def extract_state_changes(response_text: str, session_id: str) -> tuple[list[dict], list[str]]:
    """Extract state change proposals from LLM response and write to DB.

    Returns (written_changes, inserted_ids) where inserted_ids is a list of
    UUID strings for each row inserted into state_changes.
    """
    changes = []

    # Try parsing ```state-changes``` JSON block
    match = re.search(r'```state-changes\s*\n([\s\S]*?)```', response_text)
    if match:
        try:
            changes = json.loads(match.group(1))
        except json.JSONDecodeError:
            logger.warning("Failed to parse state-changes block")

    # Fallback: ask Haiku to extract implicit state changes
    if not changes:
        try:
            result = await claude_json(
                messages=[{
                    "role": "user",
                    "content": (
                        "Extract any implicit state changes (new priorities, updated projects, "
                        "resolved questions, new constraints) from this conversation response.\n\n"
                        f"{_EXTRACTION_FORMAT}\n\n"
                        f"Response:\n{response_text[:3000]}"
                    ),
                }],
                system_prompt="You are a state change extractor. Only extract clear, explicit state changes. Return valid JSON array.",
                model="haiku",
            )
            if isinstance(result, list):
                changes = result
            elif isinstance(result, dict) and "changes" in result:
                changes = result["changes"]
        except Exception:
            logger.warning("Haiku fallback extraction failed", exc_info=True)

    # Write proposals to DB
    written = []
    inserted_ids: list[str] = []
    for change in changes:
        if not isinstance(change, dict):
            continue
        change_type = change.get("type", "added")
        if change_type not in ("added", "updated", "removed"):
            change_type = "added"
        entry_title = change.get("entry_title", "")
        description = change.get("description", "")
        if not entry_title:
            continue

        # Normalise enriched fields
        change = _normalise_change(change)

        # For updated/removed changes, fuzzy-match to an existing state_entry
        target_table: str | None = None
        target_id: str | None = None
        if change_type in ("updated", "removed"):
            matched = await _fuzzy_match_entry(entry_title)
            if matched:
                target_table = "state_entries"
                target_id = matched["id"]

        # Build self-contained payload for the change_applier
        payload = {
            "category": change["category"],
            "detail": change.get("detail", description),
            "confidence": change["confidence"],
            "source": change.get("source", "inferred"),
        }

        row_id = await fetchval(
            """INSERT INTO state_changes
                   (change_type, entry_title, description, session_id,
                    target_table, target_id, payload)
               VALUES ($1, $2, $3, $4::uuid, $5, $6::uuid, $7)
               RETURNING id::text""",
            change_type,
            entry_title,
            description,
            session_id,
            target_table,
            target_id,
            json.dumps(payload),
        )
        written.append(change)
        if row_id:
            inserted_ids.append(row_id)

    return written, inserted_ids
