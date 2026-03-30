"""
Context selection engine for Enclivia sessions.

Implements a 3-level retrieval funnel:
  L0 — broad scan via OpenViking find() across vault abstracts
  L1 — re-rank top candidates using overview()
  L2 — load full content for the final selection

Always includes active state entries, constraints, and recent accepted changes.
Degrades gracefully when OpenViking is unavailable (returns DB-only context).
"""

from __future__ import annotations

import logging
from dataclasses import dataclass, field
from datetime import datetime, timedelta, timezone

from pydantic import BaseModel

from app.db import fetch

logger = logging.getLogger(__name__)

# Maximum token budget for a context packet sent to the session prompt.
TOKEN_BUDGET = 6000


# ---------------------------------------------------------------------------
# Context packet — the output of select_context()
# ---------------------------------------------------------------------------

class ContextPacket(BaseModel):
    """Everything a session prompt needs, neatly packaged."""

    vault_items: list[dict] = []
    """Selected vault items with content at the appropriate detail level."""

    state_summary: list[dict] = []
    """All active state entries (always included)."""

    recent_changes: list[dict] = []
    """Accepted state changes from the last 7 days."""

    retrieval_trace: dict = {}
    """L0/L1/L2 counts for debugging and audit."""

    token_estimate: int = 0
    """Rough token count (~4 chars per token)."""


# ---------------------------------------------------------------------------
# Internal helpers
# ---------------------------------------------------------------------------

def _estimate_tokens(text: str) -> int:
    """Rough token estimate: ~4 characters per token."""
    return max(1, len(text) // 4)


def _estimate_tokens_for_items(items: list[dict]) -> int:
    """Sum token estimates across a list of dicts (serialised as str)."""
    total = 0
    for item in items:
        total += _estimate_tokens(str(item))
    return total


async def _extract_facets(query: str) -> list[str]:
    """Use Haiku to decompose a user query into 3-5 search facets/keywords.

    Falls back to simple word splitting when the Claude service is unavailable.
    """
    try:
        from app.services.claude_service import claude_json

        result = await claude_json(
            messages=[
                {
                    "role": "user",
                    "content": (
                        f"Extract 3-5 search facets or keywords from this query. "
                        f"Return JSON: {{\"facets\": [\"...\", ...]}}\n\n"
                        f"Query: {query}"
                    ),
                }
            ],
            system_prompt=(
                "You are a search query decomposer. Extract the most important "
                "concepts, entities, and intent keywords. Return only JSON."
            ),
            model="haiku",
        )
        facets = result.get("facets", [])
        if facets:
            return facets[:5]
    except Exception as exc:
        logger.debug("Facet extraction via Haiku unavailable: %s", exc)

    # Fallback: naive keyword extraction (stop-word removal)
    stop_words = {
        "a", "an", "the", "is", "are", "was", "were", "be", "been", "being",
        "have", "has", "had", "do", "does", "did", "will", "would", "shall",
        "should", "may", "might", "must", "can", "could", "i", "me", "my",
        "we", "our", "you", "your", "he", "she", "it", "they", "them",
        "what", "which", "who", "whom", "this", "that", "these", "those",
        "am", "in", "on", "at", "to", "for", "of", "with", "by", "from",
        "about", "into", "through", "and", "but", "or", "not", "no", "so",
        "if", "then", "than", "too", "very", "just", "how", "all", "any",
    }
    words = [w.strip("?.,!\"'") for w in query.lower().split()]
    facets = [w for w in words if w and w not in stop_words]
    return facets[:5] if facets else [query[:60]]


async def _openviking_search(facets: list[str], limit: int = 20) -> list[dict]:
    """Run L0 scan via OpenViking find(). Returns candidate dicts.

    Each result dict has at least: uri, title, score.
    Returns empty list if OpenViking is unavailable.
    """
    try:
        from app.services.openviking_service import get_openviking

        client = get_openviking()
        combined_query = " ".join(facets)
        results = await client.find(combined_query, limit=limit)
        # Normalise to list[dict] regardless of OpenViking result type
        if isinstance(results, list):
            return [r if isinstance(r, dict) else dict(r) for r in results]
        return []
    except Exception as exc:
        logger.debug("OpenViking search unavailable: %s", exc)
        return []


async def _openviking_overview(uri: str) -> str | None:
    """Get L1 overview for a single URI. Returns None on failure."""
    try:
        from app.services.openviking_service import get_openviking

        client = get_openviking()
        return await client.overview(uri)
    except Exception:
        return None


async def _openviking_read(uri: str) -> str | None:
    """Get full L2 content for a single URI. Returns None on failure."""
    try:
        from app.services.openviking_service import get_openviking

        client = get_openviking()
        return await client.read(uri)
    except Exception:
        return None


async def _rank_by_relevance(
    candidates: list[dict],
    query: str,
    top_n: int = 10,
) -> list[dict]:
    """Re-rank L0 candidates using L1 overviews and Haiku scoring.

    Falls back to returning candidates as-is (ordered by original score)
    when Haiku or OpenViking is unavailable.
    """
    # Enrich candidates with L1 overviews
    enriched = []
    for c in candidates[:top_n]:
        uri = c.get("uri", "")
        overview = await _openviking_overview(uri) if uri else None
        enriched.append({**c, "overview": overview or c.get("title", "")})

    # Try Haiku-based re-ranking
    try:
        from app.services.claude_service import claude_json

        summaries = "\n".join(
            f"[{i}] {e.get('title', 'untitled')}: {e.get('overview', '')[:200]}"
            for i, e in enumerate(enriched)
        )
        result = await claude_json(
            messages=[
                {
                    "role": "user",
                    "content": (
                        f"Given this user query: \"{query}\"\n\n"
                        f"Rank these items by relevance (most relevant first). "
                        f"Return JSON: {{\"ranked_indices\": [0, 3, 1, ...]}}\n\n"
                        f"{summaries}"
                    ),
                }
            ],
            system_prompt="You are a relevance ranker. Return only JSON with ranked_indices.",
            model="haiku",
        )
        indices = result.get("ranked_indices", [])
        if indices:
            reordered = []
            seen = set()
            for idx in indices:
                if isinstance(idx, int) and 0 <= idx < len(enriched) and idx not in seen:
                    reordered.append(enriched[idx])
                    seen.add(idx)
            # Append any that Haiku missed
            for i, e in enumerate(enriched):
                if i not in seen:
                    reordered.append(e)
            return reordered
    except Exception as exc:
        logger.debug("Haiku re-ranking unavailable: %s", exc)

    return enriched


# ---------------------------------------------------------------------------
# Database loaders (always-include items)
# ---------------------------------------------------------------------------

async def _load_state_entries() -> list[dict]:
    """Load all active state entries."""
    rows = await fetch("SELECT * FROM state_entries ORDER BY updated_at DESC")
    return [
        {
            "id": str(r["id"]),
            "category": r["category"],
            "title": r["title"],
            "detail": r["detail"],
            "confidence": r["confidence"],
            "source": r["source"],
        }
        for r in rows
    ]


async def _load_recent_changes(days: int = 7) -> list[dict]:
    """Load accepted state changes from the last N days."""
    cutoff = datetime.now(timezone.utc) - timedelta(days=days)
    rows = await fetch(
        "SELECT * FROM state_changes "
        "WHERE accepted = true AND created_at >= $1 "
        "ORDER BY created_at DESC",
        cutoff,
    )
    return [
        {
            "id": str(r["id"]),
            "change_type": r["change_type"],
            "entry_title": r["entry_title"],
            "description": r["description"],
            "created_at": r["created_at"].isoformat() if r["created_at"] else "",
        }
        for r in rows
    ]


async def _load_constraint_items() -> list[dict]:
    """Load all non-archived vault items with category 'constraint'."""
    rows = await fetch(
        "SELECT * FROM vault_items "
        "WHERE category = 'constraint' AND archived = false "
        "ORDER BY importance DESC, created_at"
    )
    return [
        {
            "id": str(r["id"]),
            "category": r["category"],
            "title": r["title"],
            "body": r["body"],
            "importance": r["importance"],
        }
        for r in rows
    ]


async def _load_vault_items_for_retrieval() -> list[dict]:
    """Load all non-archived vault items (used as fallback when OpenViking is down)."""
    rows = await fetch(
        "SELECT * FROM vault_items WHERE archived = false ORDER BY importance DESC, created_at"
    )
    return [
        {
            "id": str(r["id"]),
            "category": r["category"],
            "title": r["title"],
            "body": r["body"],
            "importance": r["importance"],
        }
        for r in rows
    ]


# ---------------------------------------------------------------------------
# Main entry point
# ---------------------------------------------------------------------------

async def select_context(query: str) -> ContextPacket:
    """Select relevant context for a session query.

    Retrieval funnel:
      1. Intent analysis via Haiku — extract search facets
      2. L0 scan — OpenViking find() for ~20 candidates
      3. L1 drill — overview() + re-rank top 10 by relevance
      4. L2 load — full read() for top 3-5
      5. Always include: state entries, constraints, recent changes

    Degrades gracefully to DB-only when OpenViking/Claude are unavailable.
    """
    trace: dict = {
        "l0_candidates": 0,
        "l1_ranked": 0,
        "l2_loaded": 0,
        "facets": [],
        "openviking_available": False,
    }

    # Step 1: Extract facets
    facets = await _extract_facets(query)
    trace["facets"] = facets

    # Step 2-4: OpenViking retrieval funnel
    retrieved_items: list[dict] = []

    l0_results = await _openviking_search(facets, limit=20)
    trace["l0_candidates"] = len(l0_results)
    trace["openviking_available"] = len(l0_results) > 0

    if l0_results:
        # L1: Re-rank top 10
        l1_ranked = await _rank_by_relevance(l0_results, query, top_n=10)
        trace["l1_ranked"] = len(l1_ranked)

        # L2: Load full content for top 5
        l2_count = 0
        for item in l1_ranked[:5]:
            uri = item.get("uri", "")
            if uri:
                full_content = await _openviking_read(uri)
                if full_content is not None:
                    retrieved_items.append({
                        "title": item.get("title", "untitled"),
                        "uri": uri,
                        "content": full_content,
                        "detail_level": "L2",
                    })
                    l2_count += 1
                    continue
            # Fallback: use whatever we have from L1
            retrieved_items.append({
                "title": item.get("title", "untitled"),
                "uri": uri,
                "content": item.get("overview", item.get("title", "")),
                "detail_level": "L1",
            })
        trace["l2_loaded"] = l2_count
    else:
        # OpenViking unavailable — fall back to DB vault items with keyword matching
        logger.info("OpenViking unavailable, falling back to DB vault items")
        all_vault = await _load_vault_items_for_retrieval()

        # Simple relevance: check if any facet appears in title or body
        query_lower = query.lower()
        facets_lower = [f.lower() for f in facets]

        scored: list[tuple[int, dict]] = []
        for item in all_vault:
            score = 0
            text = f"{item['title']} {item['body']}".lower()
            for facet in facets_lower:
                if facet in text:
                    score += 1
            # Boost critical/high importance items
            if item["importance"] == "critical":
                score += 3
            elif item["importance"] == "high":
                score += 1
            scored.append((score, item))

        scored.sort(key=lambda x: x[0], reverse=True)
        for score, item in scored[:5]:
            retrieved_items.append({
                "title": item["title"],
                "category": item["category"],
                "content": item["body"],
                "importance": item["importance"],
                "detail_level": "DB",
            })
        trace["db_fallback_considered"] = len(all_vault)
        trace["db_fallback_selected"] = len(retrieved_items)

    # Step 5: Always-include items
    state_summary = await _load_state_entries()
    recent_changes = await _load_recent_changes(days=7)
    constraints = await _load_constraint_items()

    # Merge constraints into vault_items (avoid duplicates)
    constraint_ids = {item.get("id") for item in retrieved_items if item.get("id")}
    for c in constraints:
        if c["id"] not in constraint_ids:
            retrieved_items.append({
                "title": c["title"],
                "category": "constraint",
                "content": c["body"],
                "importance": c["importance"],
                "detail_level": "always",
            })

    # Step 6: Token estimation
    token_estimate = (
        _estimate_tokens_for_items(retrieved_items)
        + _estimate_tokens_for_items(state_summary)
        + _estimate_tokens_for_items(recent_changes)
    )

    # Step 7: Enforce token budget -------------------------------------------
    if token_estimate > TOKEN_BUDGET:
        # 7a — Truncate vault item content to fit within budget
        #       State summary is always-include so we trim vault items first.
        state_tokens = _estimate_tokens_for_items(state_summary)
        changes_tokens = _estimate_tokens_for_items(recent_changes)
        vault_budget = TOKEN_BUDGET - state_tokens - changes_tokens

        if vault_budget > 0 and retrieved_items:
            max_content_per_item = max(80, (vault_budget * 4) // len(retrieved_items))
            for item in retrieved_items:
                content = item.get("content") or item.get("body") or ""
                if len(content) > max_content_per_item:
                    item["content"] = content[:max_content_per_item] + "…"

        token_estimate = (
            _estimate_tokens_for_items(retrieved_items)
            + state_tokens
            + changes_tokens
        )

        # 7b — Drop lowest-relevance vault items (from the end of the list)
        while token_estimate > TOKEN_BUDGET and len(retrieved_items) > 1:
            # Keep "always" detail-level items (constraints) as long as possible
            drop_idx = None
            for i in range(len(retrieved_items) - 1, -1, -1):
                if retrieved_items[i].get("detail_level") != "always":
                    drop_idx = i
                    break
            if drop_idx is None:
                drop_idx = len(retrieved_items) - 1
            retrieved_items.pop(drop_idx)
            token_estimate = (
                _estimate_tokens_for_items(retrieved_items)
                + state_tokens
                + changes_tokens
            )

        # 7c — Narrow recent_changes window (keep only most recent N)
        while token_estimate > TOKEN_BUDGET and len(recent_changes) > 0:
            recent_changes.pop()  # already sorted most-recent-first
            changes_tokens = _estimate_tokens_for_items(recent_changes)
            token_estimate = (
                _estimate_tokens_for_items(retrieved_items)
                + state_tokens
                + changes_tokens
            )

    return ContextPacket(
        vault_items=retrieved_items,
        state_summary=state_summary,
        recent_changes=recent_changes,
        retrieval_trace=trace,
        token_estimate=token_estimate,
    )
