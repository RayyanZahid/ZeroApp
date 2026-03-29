"""
Pydantic models for the Enclivia backend.
All response models produce camelCase JSON to match the TypeScript types in mojo.ts.
"""

import json
from datetime import datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict
from pydantic.alias_generators import to_camel


# ---------------------------------------------------------------------------
# Response models (DB → JSON, camelCase output)
# ---------------------------------------------------------------------------

class VaultItemResponse(BaseModel):
    model_config = ConfigDict(alias_generator=to_camel, populate_by_name=True)

    id: str
    category: Literal["goal", "preference", "constraint", "project", "decision", "note", "reference"]
    title: str
    body: str
    importance: Literal["critical", "high", "normal"]
    created_at: str
    updated_at: str
    archived: bool


class StateEntryResponse(BaseModel):
    model_config = ConfigDict(alias_generator=to_camel, populate_by_name=True)

    id: str
    category: Literal["priority", "project", "constraint", "assumption", "open-question", "preference"]
    title: str
    detail: str
    confidence: Literal["high", "medium", "low"]
    source: Literal["user", "inferred"]
    updated_at: str


class StateChangeResponse(BaseModel):
    model_config = ConfigDict(alias_generator=to_camel, populate_by_name=True)

    id: str
    type: Literal["added", "updated", "removed"]
    entry_title: str
    description: str
    timestamp: str
    accepted: bool | None
    payload: dict | None = None
    applied_at: str | None = None
    rollback_payload: dict | None = None
    session_id: str | None = None


class RecommendationResponse(BaseModel):
    model_config = ConfigDict(alias_generator=to_camel, populate_by_name=True)

    id: str
    action: str
    rationale: str
    uncertainty: str
    relevance: Literal["high", "medium"]
    status: Literal["pending", "accepted", "rejected", "irrelevant"]
    context_refs: list[str] = []
    created_at: str


class MojoStateResponse(BaseModel):
    model_config = ConfigDict(alias_generator=to_camel, populate_by_name=True)

    vault: list[VaultItemResponse]
    state: list[StateEntryResponse]
    changes: list[StateChangeResponse]
    recommendations: list[RecommendationResponse]
    last_session_at: str | None


# ---------------------------------------------------------------------------
# Request models (JSON input → DB)
# ---------------------------------------------------------------------------

class VaultItemCreate(BaseModel):
    category: Literal["goal", "preference", "constraint", "project", "decision", "note", "reference"]
    title: str
    body: str
    importance: Literal["critical", "high", "normal"] = "normal"


class VaultItemUpdate(BaseModel):
    category: Literal["goal", "preference", "constraint", "project", "decision", "note", "reference"] | None = None
    title: str | None = None
    body: str | None = None
    importance: Literal["critical", "high", "normal"] | None = None
    archived: bool | None = None


class StateEntryCreate(BaseModel):
    category: Literal["priority", "project", "constraint", "assumption", "open-question", "preference"]
    title: str
    detail: str
    confidence: Literal["high", "medium", "low"] = "medium"
    source: Literal["user", "inferred"] = "user"


class StateEntryUpdate(BaseModel):
    category: Literal["priority", "project", "constraint", "assumption", "open-question", "preference"] | None = None
    title: str | None = None
    detail: str | None = None
    confidence: Literal["high", "medium", "low"] | None = None
    source: Literal["user", "inferred"] | None = None


class ChangeReview(BaseModel):
    accepted: bool


class RecommendationReview(BaseModel):
    status: Literal["accepted", "rejected", "irrelevant"]


# ---------------------------------------------------------------------------
# Row converter functions (asyncpg Record → Pydantic model)
# ---------------------------------------------------------------------------
# DB columns are snake_case; models produce camelCase via alias_generator.
# Some fields need renaming: change_type → type, entry_title → entryTitle,
# state_changes.created_at → timestamp.

def _iso(dt: datetime | None) -> str:
    """Convert a datetime to ISO string, or empty string if None."""
    return dt.isoformat() if dt else ""


def row_to_vault_item(row) -> VaultItemResponse:
    return VaultItemResponse(
        id=str(row["id"]),
        category=row["category"],
        title=row["title"],
        body=row["body"],
        importance=row["importance"],
        created_at=_iso(row["created_at"]),
        updated_at=_iso(row["updated_at"]),
        archived=row["archived"],
    )


def row_to_state_entry(row) -> StateEntryResponse:
    return StateEntryResponse(
        id=str(row["id"]),
        category=row["category"],
        title=row["title"],
        detail=row["detail"],
        confidence=row["confidence"],
        source=row["source"],
        updated_at=_iso(row["updated_at"]),
    )


def row_to_state_change(row) -> StateChangeResponse:
    import json as _json

    payload_raw = row.get("payload")
    if isinstance(payload_raw, str):
        try:
            payload_raw = _json.loads(payload_raw)
        except (ValueError, TypeError):
            payload_raw = None
    payload = payload_raw if isinstance(payload_raw, dict) else None

    rollback_raw = row.get("rollback_payload")
    if isinstance(rollback_raw, str):
        try:
            rollback_raw = _json.loads(rollback_raw)
        except (ValueError, TypeError):
            rollback_raw = None
    rollback = rollback_raw if isinstance(rollback_raw, dict) else None

    return StateChangeResponse(
        id=str(row["id"]),
        type=row["change_type"],
        entry_title=row["entry_title"],
        description=row["description"],
        timestamp=_iso(row["created_at"]),
        accepted=row["accepted"],
        payload=payload,
        applied_at=_iso(row.get("applied_at")) or None,
        rollback_payload=rollback,
        session_id=str(row["session_id"]) if row.get("session_id") else None,
    )


# Aliases for convenience — routers/services import these short names
VaultItem = VaultItemResponse
StateEntry = StateEntryResponse
StateChange = StateChangeResponse
Recommendation = RecommendationResponse
MojoState = MojoStateResponse


def row_to_recommendation(row) -> RecommendationResponse:
    raw_refs = row.get("context_refs")
    context_refs = raw_refs if isinstance(raw_refs, list) else []
    return RecommendationResponse(
        id=str(row["id"]),
        action=row["action"],
        rationale=row["rationale"],
        uncertainty=row["uncertainty"] or "",
        relevance=row["relevance"],
        status=row["status"],
        context_refs=context_refs,
        created_at=_iso(row["created_at"]),
    )


# ---------------------------------------------------------------------------
# Session models
# ---------------------------------------------------------------------------

class SessionResponse(BaseModel):
    model_config = ConfigDict(alias_generator=to_camel, populate_by_name=True)
    id: str
    title: str | None
    started_at: str
    committed_at: str | None
    summary: str | None
    context_used: dict | None
    status: str


class SessionMessageResponse(BaseModel):
    model_config = ConfigDict(alias_generator=to_camel, populate_by_name=True)
    id: str
    role: str
    content: str
    created_at: str


class SessionDetailResponse(BaseModel):
    model_config = ConfigDict(alias_generator=to_camel, populate_by_name=True)
    session: SessionResponse
    messages: list[SessionMessageResponse]


class RetrievalTraceResponse(BaseModel):
    model_config = ConfigDict(alias_generator=to_camel, populate_by_name=True)
    l0_count: int = 0
    l1_count: int = 0
    l2_count: int = 0
    facets: list[str] = []


class ContextUsedResponse(BaseModel):
    model_config = ConfigDict(alias_generator=to_camel, populate_by_name=True)
    vault_items: list[dict]
    state_summary: list[dict]
    recent_changes: list[dict]
    retrieval_trace: RetrievalTraceResponse
    token_estimate: int


class CreateSessionResponse(BaseModel):
    model_config = ConfigDict(alias_generator=to_camel, populate_by_name=True)
    session: SessionResponse
    context_used: ContextUsedResponse | None


class SessionCreate(BaseModel):
    title: str | None = None


class MessageCreate(BaseModel):
    content: str


class CommitResult(BaseModel):
    model_config = ConfigDict(alias_generator=to_camel, populate_by_name=True)
    memories_extracted: int
    recommendations_generated: int
    summary: str


# Row converters — sessions
def row_to_session(row) -> SessionResponse:
    return SessionResponse(
        id=str(row["id"]),
        title=row["title"],
        started_at=_iso(row["started_at"]),
        committed_at=_iso(row.get("committed_at")),
        summary=row.get("summary"),
        context_used=json.loads(row["context_used"]) if isinstance(row.get("context_used"), str) else row.get("context_used"),
        status=row["status"],
    )


def row_to_session_message(row) -> SessionMessageResponse:
    return SessionMessageResponse(
        id=str(row["id"]),
        role=row["role"],
        content=row["content"],
        created_at=_iso(row["created_at"]),
    )
