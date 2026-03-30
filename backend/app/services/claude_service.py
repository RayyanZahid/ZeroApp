"""
Claude LLM Client — AWS Bedrock Edition (Python)

Mirrors the TypeScript client at src/lib/claude.ts.
Uses AsyncAnthropicBedrock for async compatibility with FastAPI.

Models: "haiku" | "sonnet" | "opus" (defaults to "sonnet")
"""

import json
import os
import re
from collections.abc import AsyncGenerator

from anthropic import AsyncAnthropicBedrock

from app.config import get_settings

# ---------------------------------------------------------------------------
# Model map (mirrors TypeScript MODEL_MAP)
# ---------------------------------------------------------------------------

MODEL_MAP: dict[str, str] = {
    "haiku": os.environ.get(
        "BEDROCK_HAIKU_MODEL", "us.anthropic.claude-haiku-4-5-20251001-v1:0"
    ),
    "sonnet": os.environ.get(
        "BEDROCK_SONNET_MODEL", "us.anthropic.claude-sonnet-4-6"
    ),
    "opus": os.environ.get(
        "BEDROCK_OPUS_MODEL", "us.anthropic.claude-opus-4-6-v1"
    ),
}


def _resolve_model(model: str = "sonnet") -> str:
    return MODEL_MAP.get(model, MODEL_MAP["sonnet"])


def _get_client() -> AsyncAnthropicBedrock:
    """Create an AsyncAnthropicBedrock client from settings."""
    settings = get_settings()
    return AsyncAnthropicBedrock(
        aws_access_key=settings.aws_access_key_id,
        aws_secret_key=settings.aws_secret_access_key,
        aws_region=settings.aws_region,
    )


# ---------------------------------------------------------------------------
# Public API
# ---------------------------------------------------------------------------


async def claude_message(
    messages: list[dict],
    system_prompt: str = "",
    model: str = "sonnet",
    max_tokens: int = 8192,
) -> str:
    """Query Claude and return the full text response."""
    client = _get_client()
    kwargs: dict = {
        "model": _resolve_model(model),
        "max_tokens": max_tokens,
        "messages": messages,
    }
    if system_prompt:
        kwargs["system"] = system_prompt

    response = await client.messages.create(**kwargs)

    return "".join(
        block.text for block in response.content if block.type == "text"
    )


async def claude_json(
    messages: list[dict],
    system_prompt: str = "",
    model: str = "sonnet",
) -> dict:
    """Query Claude and parse the response as JSON.

    Handles markdown code fences that Claude sometimes wraps JSON in.
    """
    raw = await claude_message(messages, system_prompt=system_prompt, model=model)

    # Strip markdown fences if present
    cleaned = re.sub(r"^```(?:json)?\s*\n?", "", raw.strip())
    cleaned = re.sub(r"\n?```\s*$", "", cleaned)

    # Try direct parse first (handles clean responses after fence stripping)
    try:
        return json.loads(cleaned)
    except json.JSONDecodeError:
        pass

    # Fallback: lazy regex extraction
    for pattern in [r"\[[\s\S]*?\]", r"\{[\s\S]*?\}"]:
        match = re.search(pattern, cleaned)
        if match:
            try:
                return json.loads(match.group(0))
            except json.JSONDecodeError:
                continue

    raise ValueError(f"No JSON found in Claude response: {raw[:200]}")


async def claude_stream(
    messages: list[dict],
    system_prompt: str = "",
    model: str = "sonnet",
    max_tokens: int = 16384,
) -> AsyncGenerator[str, None]:
    """Query Claude and yield text chunks as they arrive.

    True token-by-token streaming via Bedrock.
    """
    client = _get_client()
    kwargs: dict = {
        "model": _resolve_model(model),
        "max_tokens": max_tokens,
        "messages": messages,
    }
    if system_prompt:
        kwargs["system"] = system_prompt

    async with client.messages.stream(**kwargs) as stream:
        async for text in stream.text_stream:
            yield text
