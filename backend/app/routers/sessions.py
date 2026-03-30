"""
Session CRUD + message streaming via SSE.

Endpoints:
  POST   /api/sessions                        — create session
  GET    /api/sessions                         — list sessions
  GET    /api/sessions/{session_id}            — session detail with messages
  POST   /api/sessions/{session_id}/messages   — add message, stream LLM response
  POST   /api/sessions/{session_id}/commit     — commit session
"""

import json
import logging

from typing import Optional

from fastapi import APIRouter, HTTPException, Query
from fastapi.responses import StreamingResponse

from app.db import execute, fetch, fetchrow, fetchval
from app.models import (
    CommitResult,
    ContextUsedResponse,
    CreateSessionResponse,
    MessageCreate,
    RetrievalTraceResponse,
    SessionCreate,
    SessionDetailResponse,
    SessionMessageResponse,
    SessionResponse,
    row_to_session,
    row_to_session_message,
)
from app.services.claude_service import claude_stream
from app.services.context import ContextPacket, select_context
from app.services.extraction import extract_state_changes
from app.services.prompt_builder import build_session_prompt
from app.services.session_service import commit_session

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/api/sessions", tags=["sessions"])


# ── Create session ────────────────────────────────────────────────────────

@router.post("", response_model=CreateSessionResponse)
async def create_session(body: SessionCreate):
    """Create a new session, selecting context based on the title."""
    title = body.title or "general work session"

    # Select context for this session
    context = await select_context(title)
    context_used = context.model_dump()

    row = await fetchrow(
        """INSERT INTO sessions (title, context_used)
           VALUES ($1, $2)
           RETURNING *""",
        title,
        json.dumps(context_used),
    )

    # Transform retrieval trace keys to match frontend expectations
    trace = context_used.get("retrieval_trace", {})
    context_response = ContextUsedResponse(
        vault_items=context_used.get("vault_items", []),
        state_summary=context_used.get("state_summary", []),
        recent_changes=context_used.get("recent_changes", []),
        retrieval_trace=RetrievalTraceResponse(
            l0_count=trace.get("l0_candidates", 0),
            l1_count=trace.get("l1_ranked", 0),
            l2_count=trace.get("l2_loaded", 0),
            facets=trace.get("facets", []),
        ),
        token_estimate=context_used.get("token_estimate", 0),
    )

    return CreateSessionResponse(
        session=row_to_session(row),
        context_used=context_response,
    )


# ── List sessions ─────────────────────────────────────────────────────────

@router.get("", response_model=list[SessionResponse])
async def list_sessions(status: Optional[str] = Query(None)):
    """List sessions, most recent first. Optionally filter by status."""
    if status:
        rows = await fetch(
            "SELECT * FROM sessions WHERE status = $1 ORDER BY started_at DESC",
            status,
        )
    else:
        rows = await fetch("SELECT * FROM sessions ORDER BY started_at DESC")
    return [row_to_session(r) for r in rows]


# ── Get session detail ────────────────────────────────────────────────────

@router.get("/{session_id}", response_model=SessionDetailResponse)
async def get_session(session_id: str):
    """Get a session with all its messages."""
    session_row = await fetchrow(
        "SELECT * FROM sessions WHERE id = $1::uuid", session_id
    )
    if not session_row:
        raise HTTPException(status_code=404, detail="Session not found")

    message_rows = await fetch(
        "SELECT * FROM session_messages WHERE session_id = $1::uuid ORDER BY created_at",
        session_id,
    )

    return SessionDetailResponse(
        session=row_to_session(session_row),
        messages=[row_to_session_message(r) for r in message_rows],
    )


# ── Post message + stream response ───────────────────────────────────────

@router.post("/{session_id}/messages")
async def post_message(session_id: str, body: MessageCreate):
    """Add a user message, stream the LLM response via SSE."""
    # Verify session exists and is active
    session_row = await fetchrow(
        "SELECT * FROM sessions WHERE id = $1::uuid", session_id
    )
    if not session_row:
        raise HTTPException(status_code=404, detail="Session not found")
    if session_row["status"] != "active":
        raise HTTPException(status_code=400, detail="Session is not active")

    # Load context from session's context_used
    context_data = session_row["context_used"]
    if isinstance(context_data, str):
        context_data = json.loads(context_data)
    context = ContextPacket(**context_data) if context_data else ContextPacket()

    # Build system prompt from context
    system_prompt = build_session_prompt(context)

    # Load existing conversation history
    history_rows = await fetch(
        "SELECT role, content FROM session_messages WHERE session_id = $1::uuid ORDER BY created_at",
        session_id,
    )
    messages = [{"role": r["role"], "content": r["content"]} for r in history_rows]

    # Save user message to DB
    await execute(
        """INSERT INTO session_messages (session_id, role, content)
           VALUES ($1::uuid, 'user', $2)""",
        session_id,
        body.content,
    )

    # Add user message to conversation
    messages.append({"role": "user", "content": body.content})

    async def event_stream():
        full_response = []
        try:
            async for chunk in claude_stream(
                messages=messages,
                system_prompt=system_prompt,
                model="sonnet",
            ):
                full_response.append(chunk)
                yield f"data: {json.dumps(chunk)}\n\n"
        except Exception as e:
            logger.error("Stream error: %s", e, exc_info=True)
            yield "data: [ERROR] An error occurred\n\n"

        # Save assistant message to DB
        assistant_text = "".join(full_response)
        if assistant_text:
            await execute(
                """INSERT INTO session_messages (session_id, role, content)
                   VALUES ($1::uuid, 'assistant', $2)""",
                session_id,
                assistant_text,
            )

            # Extract state change proposals and emit their IDs
            try:
                _changes, change_ids = await extract_state_changes(assistant_text, session_id)
                if change_ids:
                    yield f"data: [CHANGES]{json.dumps({'ids': change_ids})}\n\n"
            except Exception:
                logger.warning("State change extraction failed", exc_info=True)

        yield "data: [DONE]\n\n"

    return StreamingResponse(
        event_stream(),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "Connection": "keep-alive",
            "X-Accel-Buffering": "no",
        },
    )


# ── Commit session ────────────────────────────────────────────────────────

@router.post("/{session_id}/commit", response_model=CommitResult)
async def commit_session_endpoint(session_id: str):
    """Commit a session: generate summary, recommendations, update status."""
    session_row = await fetchrow(
        "SELECT * FROM sessions WHERE id = $1::uuid", session_id
    )
    if not session_row:
        raise HTTPException(status_code=404, detail="Session not found")
    if session_row["status"] != "active":
        raise HTTPException(status_code=400, detail="Session is not active")

    try:
        result = await commit_session(session_id)
    except ValueError as e:
        raise HTTPException(status_code=404, detail=str(e))

    return CommitResult(
        memories_extracted=result["memories_extracted"],
        recommendations_generated=result["recommendations_generated"],
        summary=result["summary"],
    )
