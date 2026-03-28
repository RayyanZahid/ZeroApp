"""
Session prompt assembly for Enclivia.

Builds a structured system prompt from a ContextPacket, giving the LLM
grounded awareness of the user's priorities, vault content, recent changes,
and standing constraints.
"""

from __future__ import annotations

from app.services.context import ContextPacket


def build_session_prompt(context: ContextPacket) -> str:
    """Assemble a system prompt from a ContextPacket.

    The prompt is structured so the model can ground its responses in
    real user context and propose structured state changes when warranted.
    """
    sections: list[str] = []

    # ── Active Priorities ────────────────────────────────────────────
    priorities = [
        e for e in context.state_summary if e.get("category") == "priority"
    ]
    if priorities:
        lines = []
        for p in priorities:
            conf = p.get("confidence", "medium")
            source = p.get("source", "")
            source_tag = f" [{source}]" if source else ""
            lines.append(f"- **{p['title']}** (confidence: {conf}{source_tag})")
            if p.get("detail"):
                lines.append(f"  {p['detail']}")
        sections.append("### Active Priorities\n" + "\n".join(lines))
    else:
        sections.append("### Active Priorities\nNo priorities currently set.")

    # ── Current State (non-priority entries) ─────────────────────────
    non_priorities = [
        e for e in context.state_summary if e.get("category") != "priority"
    ]
    if non_priorities:
        by_category: dict[str, list[dict]] = {}
        for e in non_priorities:
            cat = e.get("category", "other")
            by_category.setdefault(cat, []).append(e)

        lines = []
        for cat, entries in sorted(by_category.items()):
            lines.append(f"\n**{cat.replace('-', ' ').title()}**")
            for e in entries:
                conf = e.get("confidence", "medium")
                lines.append(f"- {e['title']} (confidence: {conf}): {e.get('detail', '')}")
        sections.append("### Current State" + "\n".join(lines))

    # ── Relevant Context (retrieved for this session) ────────────────
    if context.vault_items:
        lines = []
        for item in context.vault_items:
            title = item.get("title", "Untitled")
            detail_level = item.get("detail_level", "")
            category = item.get("category", "")
            importance = item.get("importance", "")

            header_parts = [f"**{title}**"]
            if category:
                header_parts.append(f"[{category}]")
            if importance:
                header_parts.append(f"({importance})")

            lines.append(f"#### {' '.join(header_parts)}")
            content = item.get("content", "")
            if content:
                lines.append(content)
            lines.append("")  # blank line between items
        sections.append(
            "### Relevant Context (retrieved for this session)\n"
            + "\n".join(lines)
        )

    # ── Standing Constraints ─────────────────────────────────────────
    constraints = [
        e for e in context.state_summary if e.get("category") == "constraint"
    ]
    constraint_vault = [
        item for item in context.vault_items
        if item.get("category") == "constraint"
    ]

    constraint_lines = []
    seen_titles: set[str] = set()

    for c in constraints:
        title = c.get("title", "")
        if title not in seen_titles:
            constraint_lines.append(f"- **{title}**: {c.get('detail', '')}")
            seen_titles.add(title)

    for c in constraint_vault:
        title = c.get("title", "")
        if title not in seen_titles:
            constraint_lines.append(f"- **{title}**: {c.get('content', '')}")
            seen_titles.add(title)

    if constraint_lines:
        sections.append(
            "### Standing Constraints\n" + "\n".join(constraint_lines)
        )

    # ── Recent Changes ───────────────────────────────────────────────
    if context.recent_changes:
        lines = []
        for ch in context.recent_changes:
            change_type = ch.get("change_type", "updated")
            entry = ch.get("entry_title", "")
            desc = ch.get("description", "")
            date = ch.get("created_at", "")[:10]  # YYYY-MM-DD
            lines.append(f"- [{change_type}] **{entry}**: {desc} ({date})")
        sections.append("### Recent Changes\n" + "\n".join(lines))

    # ── Assemble final prompt ────────────────────────────────────────
    context_block = "\n\n".join(sections)

    return f"""## Your Current Understanding of This User

{context_block}

---
You are assisting with a personal strategic workspace called Enclivia. \
Ground your responses in the context above. Be direct and specific.

When you identify potential state changes (new priorities, updated projects, \
resolved questions, etc.), output them as structured JSON at the end of your \
response in a ```state-changes``` block:

```state-changes
[
  {{
    "type": "added|updated|removed",
    "entry_title": "short title for the state entry",
    "description": "one-line summary of the change",
    "category": "priority|project|constraint|assumption|open-question|preference",
    "detail": "full text or reasoning behind this entry",
    "confidence": "high|medium|low"
  }}
]
```

Field notes:
- **category**: classify the entry. Use "assumption" if unsure.
- **detail**: provide the substantive content — what you would write in a state entry. Falls back to description if omitted.
- **confidence**: how certain you are this change is warranted based on the conversation.

Only propose state changes when there is clear evidence from the conversation. \
Do not fabricate changes. Changes require user review before taking effect."""
