"""
Confidence decay engine.

Finds stale state_entries and vault_items and creates review proposals
(state_changes rows) so the user can decide what to do.
"""

import json
import logging

from app.db import execute, fetch, fetchrow

logger = logging.getLogger(__name__)

# Thresholds (days)
STATE_STALENESS_DAYS = 30
VAULT_STALENESS_DAYS = 60

# Confidence downgrade mapping
_DOWNGRADE = {"high": "medium", "medium": "low"}


async def run_decay_check() -> dict:
    """Run a full decay check and create proposals for stale items.

    Returns a report dict:
        {"decayed_entries": N, "flagged_vault_items": M, "proposals_created": P}
    """
    proposals_created = 0

    # ── 1. Stale state_entries: confidence decay ──────────────────────────
    stale_entries = await fetch(
        """
        SELECT id, title, confidence,
               EXTRACT(DAY FROM NOW() - updated_at)::int AS days_stale
        FROM state_entries
        WHERE updated_at < NOW() - INTERVAL '1 day' * $1
          AND confidence != 'low'
        """,
        STATE_STALENESS_DAYS,
    )

    for row in stale_entries:
        new_confidence = _DOWNGRADE.get(row["confidence"])
        if new_confidence is None:
            continue  # shouldn't happen, but guard

        # Skip if a pending proposal already exists for this entry
        existing = await fetchrow(
            """SELECT 1 FROM state_changes
               WHERE target_id = $1 AND change_type = 'updated'
                 AND accepted IS NULL LIMIT 1""",
            row["id"],
        )
        if existing:
            continue

        days = row["days_stale"]
        await execute(
            """
            INSERT INTO state_changes
                (id, change_type, entry_title, description, target_table, target_id, payload, accepted, created_at)
            VALUES
                (gen_random_uuid(), 'updated', $1, $2, 'state_entries', $3,
                 $4::jsonb, NULL, NOW())
            """,
            row["title"],
            f"Confidence decayed due to staleness (last updated {days} days ago)",
            row["id"],
            json.dumps({"confidence": new_confidence}),
        )
        proposals_created += 1

    decayed_entries = len(stale_entries)

    # ── 2. Stale vault_items: removal suggestion ──────────────────────────
    stale_vault = await fetch(
        """
        SELECT id, title,
               EXTRACT(DAY FROM NOW() - updated_at)::int AS days_stale
        FROM vault_items
        WHERE updated_at < NOW() - INTERVAL '1 day' * $1
          AND NOT archived
        """,
        VAULT_STALENESS_DAYS,
    )

    for row in stale_vault:
        # Skip if a pending proposal already exists for this item
        existing = await fetchrow(
            """SELECT 1 FROM state_changes
               WHERE target_id = $1 AND change_type = 'removed'
                 AND accepted IS NULL LIMIT 1""",
            row["id"],
        )
        if existing:
            continue

        days = row["days_stale"]
        await execute(
            """
            INSERT INTO state_changes
                (id, change_type, entry_title, description, target_table, target_id, payload, accepted, created_at)
            VALUES
                (gen_random_uuid(), 'removed', $1, $2, 'vault_items', $3,
                 NULL, NULL, NOW())
            """,
            row["title"],
            f"Vault item may be outdated — last updated {days} days ago. Review whether it's still relevant.",
            row["id"],
        )
        proposals_created += 1

    flagged_vault_items = len(stale_vault)

    report = {
        "decayed_entries": decayed_entries,
        "flagged_vault_items": flagged_vault_items,
        "proposals_created": proposals_created,
    }
    logger.info("Decay check complete: %s", report)
    return report
