"""
OpenViking lifecycle and sync service.

Manages a singleton AsyncOpenViking instance and provides helpers to sync
Vault items and Mocho state entries into the OpenViking knowledge base.
"""
from __future__ import annotations

import logging
import tempfile
from pathlib import Path
from typing import Any

try:
    from openviking import AsyncOpenViking
except ImportError:
    AsyncOpenViking = None  # type: ignore[misc]

from app.db import fetch

logger = logging.getLogger(__name__)

# ---------------------------------------------------------------------------
# Singleton
# ---------------------------------------------------------------------------

_client: Any = None

OPENVIKING_DATA_DIR = Path("./openviking_data")


async def init_openviking():
    """Create and initialize the OpenViking singleton."""
    global _client
    if AsyncOpenViking is None:
        logger.warning("OpenViking package not installed — running without vector search")
        return None
    _client = AsyncOpenViking(path=str(OPENVIKING_DATA_DIR))
    await _client.initialize()
    logger.info("OpenViking initialized at %s", OPENVIKING_DATA_DIR)
    return _client


def get_openviking() -> AsyncOpenViking:
    """Return the singleton. Raises if not initialized."""
    if _client is None:
        raise RuntimeError(
            "OpenViking not initialized. Call init_openviking() first."
        )
    return _client


async def close_openviking() -> None:
    """Gracefully shut down OpenViking."""
    global _client
    if _client is not None:
        await _client.close()
        _client = None
        logger.info("OpenViking closed.")


# ---------------------------------------------------------------------------
# Sync helpers
# ---------------------------------------------------------------------------


def _vault_item_to_markdown(item: dict) -> str:
    """Convert a vault item record to a markdown string."""
    lines = [f"# {item.get('title', 'Untitled')}"]
    lines.append(f"\n**Category**: {item.get('category', 'unknown')}")
    if item.get("content"):
        lines.append(f"\n{item['content']}")
    if item.get("metadata"):
        lines.append(f"\n**Metadata**: {item['metadata']}")
    return "\n".join(lines)


def _state_entry_to_markdown(entry: dict) -> str:
    """Convert a state entry record to a markdown string."""
    lines = [f"# {entry.get('key', 'Untitled')}"]
    lines.append(f"\n**Category**: {entry.get('category', 'unknown')}")
    if entry.get("value"):
        lines.append(f"\n{entry['value']}")
    if entry.get("confidence") is not None:
        lines.append(f"\n**Confidence**: {entry['confidence']}")
    if entry.get("source"):
        lines.append(f"\n**Source**: {entry['source']}")
    return "\n".join(lines)


async def _add_content(content: str, target_uri: str) -> None:
    """Write content to a temp file and add it to OpenViking."""
    client = get_openviking()
    with tempfile.NamedTemporaryFile(
        mode="w", suffix=".md", delete=False
    ) as tmp:
        tmp.write(content)
        tmp.flush()
        tmp_path = tmp.name

    try:
        await client.add_resource(
            path=tmp_path,
            to=target_uri,
            reason="sync from Enclivia DB",
            wait=True,
            build_index=True,
        )
    finally:
        Path(tmp_path).unlink(missing_ok=True)


async def sync_vault_item(item: dict) -> None:
    """Upsert a single vault item into OpenViking."""
    category = item.get("category", "unknown")
    item_id = item.get("id", "unknown")
    uri = f"viking://vault/{category}/{item_id}"
    md = _vault_item_to_markdown(item)
    await _add_content(md, uri)
    logger.debug("Synced vault item %s", uri)


async def sync_state_entry(entry: dict) -> None:
    """Upsert a single state entry into OpenViking."""
    category = entry.get("category", "unknown")
    entry_id = entry.get("id", "unknown")
    uri = f"viking://state/{category}/{entry_id}"
    md = _state_entry_to_markdown(entry)
    await _add_content(md, uri)
    logger.debug("Synced state entry %s", uri)


async def sync_all() -> None:
    """Fetch all vault items and state entries from DB and sync to OpenViking."""
    if _client is None:
        logger.info("OpenViking not initialized — skipping sync")
        return

    # Sync vault items
    vault_rows = await fetch("SELECT * FROM vault_items")
    for row in vault_rows:
        try:
            await sync_vault_item(dict(row))
        except Exception:
            logger.exception("Failed to sync vault item %s", row.get("id"))

    # Sync state entries
    state_rows = await fetch("SELECT * FROM state_entries")
    for row in state_rows:
        try:
            await sync_state_entry(dict(row))
        except Exception:
            logger.exception("Failed to sync state entry %s", row.get("id"))

    logger.info(
        "OpenViking sync complete: %d vault items, %d state entries",
        len(vault_rows),
        len(state_rows),
    )
