"""
asyncpg pool management and convenience wrappers.
Auto-applies schema.sql on first startup if tables are missing.
"""

from pathlib import Path
from typing import Any

import asyncpg

from app.config import get_settings

_pool: asyncpg.Pool | None = None

BACKEND_DIR = Path(__file__).resolve().parent.parent
SCHEMA_PATH = BACKEND_DIR / "schema.sql"


async def init_pool() -> asyncpg.Pool | None:
    """Create the connection pool and auto-apply schema if needed."""
    global _pool
    settings = get_settings()
    try:
        _pool = await asyncpg.create_pool(settings.ghost_database_url, min_size=1, max_size=10)
    except (OSError, asyncpg.PostgresError, Exception) as exc:
        import logging
        logging.getLogger(__name__).warning("Could not connect to database: %s — running without DB", exc)
        _pool = None
        return None

    # Auto-apply schema if vault_items table doesn't exist
    async with _pool.acquire() as conn:
        exists = await conn.fetchval(
            "SELECT EXISTS ("
            "  SELECT 1 FROM information_schema.tables"
            "  WHERE table_name = 'vault_items'"
            ")"
        )
        if not exists:
            schema_sql = SCHEMA_PATH.read_text()
            await conn.execute(schema_sql)

    return _pool


async def close_pool() -> None:
    """Gracefully close the connection pool."""
    global _pool
    if _pool is not None:
        await _pool.close()
        _pool = None


def get_pool() -> asyncpg.Pool | None:
    """Return the current pool, or None if DB is unavailable."""
    return _pool


# ---------------------------------------------------------------------------
# Convenience wrappers
# ---------------------------------------------------------------------------

async def fetch(query: str, *args: Any) -> list[asyncpg.Record]:
    """Execute a query and return all rows."""
    pool = get_pool()
    if pool is None:
        return []
    async with pool.acquire() as conn:
        return await conn.fetch(query, *args)


async def fetchrow(query: str, *args: Any) -> asyncpg.Record | None:
    """Execute a query and return a single row (or None)."""
    pool = get_pool()
    if pool is None:
        return None
    async with pool.acquire() as conn:
        return await conn.fetchrow(query, *args)


async def fetchval(query: str, *args: Any) -> Any:
    """Execute a query and return a single value."""
    pool = get_pool()
    if pool is None:
        return None
    async with pool.acquire() as conn:
        return await conn.fetchval(query, *args)


async def execute(query: str, *args: Any) -> str:
    """Execute a query and return the status string."""
    pool = get_pool()
    if pool is None:
        return "NO_DB"
    async with pool.acquire() as conn:
        return await conn.execute(query, *args)
