"""
Session commit logic for Enclivia.

Handles session finalization: summary generation, recommendation creation,
memory extraction, and status update.
"""

import json
import logging
from app.db import fetch, fetchrow, execute
from app.services.claude_service import claude_message, claude_json

logger = logging.getLogger(__name__)


async def _extract_memories(summary: str, convo_text: str, session_id: str) -> int:
    """Extract 1-3 learnings from a session and persist them.

    Each memory is stored as a vault_item (category='note') and synced to
    OpenViking for semantic retrieval.  Degrades gracefully — DB insert
    failures are logged but do not propagate; OpenViking sync failures are
    logged and the memory still counts (it lives in Postgres).

    Returns the number of successfully persisted memories.
    """
    # Ask Haiku to extract concise, durable learnings
    extraction = await claude_json(
        messages=[
            {
                "role": "user",
                "content": (
                    "Extract 1-3 key learnings or memories from this session that "
                    "would be valuable to remember in future sessions. Each memory "
                    "should be a durable insight, decision, preference, or fact — "
                    "not a transient action item.\n\n"
                    "Return JSON: {\"memories\": [{\"title\": \"...\", \"body\": \"...\"}]}\n\n"
                    f"Session summary: {summary}\n\n"
                    f"Conversation:\n{convo_text[:4000]}"
                ),
            }
        ],
        system_prompt=(
            "You are a memory extraction engine. Identify durable learnings, "
            "decisions, stated preferences, or important facts from the session. "
            "Keep each memory concise (title < 80 chars, body < 300 chars). "
            "Return only JSON."
        ),
        model="haiku",
    )

    raw_memories = extraction.get("memories", [])
    if not isinstance(raw_memories, list):
        return 0

    persisted = 0
    for mem in raw_memories[:3]:
        if not isinstance(mem, dict) or not mem.get("title"):
            continue
        title = str(mem["title"])[:200]
        body = str(mem.get("body", ""))[:2000]

        # Persist to Postgres vault_items
        try:
            row = await fetchrow(
                """INSERT INTO vault_items (category, title, body, importance)
                   VALUES ('note', $1, $2, 'normal')
                   RETURNING id""",
                title,
                body,
            )
            item_id = str(row["id"]) if row else None
        except Exception:
            logger.warning("Failed to insert memory into vault_items", exc_info=True)
            continue

        persisted += 1

        # Best-effort sync to OpenViking
        try:
            from app.services.openviking_service import sync_vault_item

            await sync_vault_item({
                "id": item_id,
                "category": "note",
                "title": title,
                "content": body,
            })
            logger.info("Memory synced to OpenViking: %s", title)
        except Exception:
            logger.debug(
                "OpenViking sync skipped for memory '%s' (service unavailable)",
                title,
                exc_info=True,
            )

    return persisted


async def commit_session(session_id: str) -> dict:
    """Commit a session: generate summary, extract memories, create recommendations, update status."""
    # Load session + messages
    session = await fetchrow("SELECT * FROM sessions WHERE id = $1::uuid", session_id)
    if not session:
        raise ValueError(f"Session {session_id} not found")

    messages = await fetch(
        "SELECT * FROM session_messages WHERE session_id = $1::uuid ORDER BY created_at",
        session_id,
    )

    # Build conversation text for summary
    convo_text = "\n".join(f"{m['role']}: {m['content'][:500]}" for m in messages)

    # Generate summary via Haiku
    summary = ""
    try:
        summary = await claude_message(
            messages=[{"role": "user", "content": f"Summarize this work session in 2-3 sentences. Focus on decisions made, questions resolved, and next steps identified.\n\nConversation:\n{convo_text[:4000]}"}],
            system_prompt="You are a concise session summarizer.",
            model="haiku",
            max_tokens=256,
        )
    except Exception:
        logger.warning("Summary generation failed", exc_info=True)
        summary = "Session committed without summary."

    # Extract memories from session into Vault + OpenViking
    memories_extracted = 0
    try:
        memories_extracted = await _extract_memories(summary, convo_text, session_id)
        logger.info("Extracted %d memories from session %s", memories_extracted, session_id)
    except Exception:
        logger.warning("Memory extraction failed for session %s", session_id, exc_info=True)

    # Generate 2-5 context-grounded recommendations
    recs_generated = 0
    try:
        # Load current state and vault items to ground recommendations
        state_rows = await fetch("SELECT category, title, detail FROM state_entries ORDER BY updated_at DESC")
        vault_rows = await fetch(
            "SELECT category, title, body FROM vault_items WHERE archived = false ORDER BY importance DESC, created_at"
        )

        # Build context block for the prompt
        context_lines = []
        for r in state_rows:
            context_lines.append(f"[state/{r['category']}] {r['title']}: {r['detail'][:200]}")
        for r in vault_rows:
            context_lines.append(f"[vault/{r['category']}] {r['title']}: {r['body'][:200]}")
        context_block = "\n".join(context_lines) if context_lines else "(no context available)"

        recs = await claude_json(
            messages=[{"role": "user", "content": (
                "Based on this work session and the user's current context, suggest 2-5 concrete next actions.\n"
                "For each, provide:\n"
                "  - action: what to do\n"
                "  - rationale: why\n"
                "  - uncertainty: what's unclear\n"
                "  - relevance: 'high' or 'medium'\n"
                "  - context_refs: a list of 1-3 strings referencing specific state entries or vault items "
                "that ground this recommendation (e.g. \"priority: Launch MVP\", \"constraint: Budget limit $50k\", "
                "\"goal: Reduce churn by 20%\"). Only reference items from the context below.\n\n"
                f"Session summary: {summary}\n\n"
                f"Full conversation:\n{convo_text[:3000]}\n\n"
                f"Current context:\n{context_block[:3000]}"
            )}],
            system_prompt=(
                "You are a strategic advisor. Return JSON: {\"recommendations\": [{\"action\": \"..\", "
                "\"rationale\": \"..\", \"uncertainty\": \"..\", \"relevance\": \"high\"|\"medium\", "
                "\"context_refs\": [\"..\"]}]}. Each context_ref should be a short string in the form "
                "\"category: title\" referencing a specific state entry or vault item from the provided context."
            ),
            model="haiku",
        )
        if isinstance(recs, dict) and "recommendations" in recs:
            recs = recs["recommendations"]
        if isinstance(recs, list):
            for rec in recs[:5]:
                if not isinstance(rec, dict) or not rec.get("action"):
                    continue
                # Extract and validate context_refs
                raw_refs = rec.get("context_refs", [])
                context_refs = [str(r)[:200] for r in raw_refs if isinstance(r, str)][:5]
                await execute(
                    """INSERT INTO recommendations (action, rationale, uncertainty, relevance, session_id, context_refs)
                       VALUES ($1, $2, $3, $4, $5::uuid, $6::jsonb)""",
                    rec.get("action", ""),
                    rec.get("rationale", ""),
                    rec.get("uncertainty", ""),
                    rec.get("relevance", "medium") if rec.get("relevance") in ("high", "medium") else "medium",
                    session_id,
                    json.dumps(context_refs),
                )
                recs_generated += 1
    except Exception:
        logger.warning("Recommendation generation failed", exc_info=True)

    # Update session status
    await execute(
        "UPDATE sessions SET status = 'committed', committed_at = now(), summary = $1 WHERE id = $2::uuid",
        summary, session_id,
    )

    return {
        "memories_extracted": memories_extracted,
        "recommendations_generated": recs_generated,
        "summary": summary,
    }
