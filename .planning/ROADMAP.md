# ROADMAP: Enclivia Production Backend

> From localStorage prototype to deployment-ready personal AI OS.
> Three phases. Each phase is independently demoable and shippable.

---

## Phase 1: Foundation — Ghost + Python Backend + Persistence

**Goal**: Replace localStorage with real Postgres persistence. Enclivia state survives browser clears, works across devices, and has a proper API.

### 1.1 Ghost Setup & Schema

**Ghost database creation:**
```bash
ghost create --name enclivia-core
```

**Schema design** — single database, multiple tables:

```sql
-- Vault: durable context items
CREATE TABLE vault_items (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    category        TEXT NOT NULL CHECK (category IN (
                        'goal','preference','constraint','project',
                        'decision','note','reference')),
    title           TEXT NOT NULL,
    body            TEXT NOT NULL,
    importance      TEXT NOT NULL DEFAULT 'normal' CHECK (importance IN ('critical','high','normal')),
    archived        BOOLEAN DEFAULT FALSE,
    created_at      TIMESTAMPTZ DEFAULT NOW(),
    updated_at      TIMESTAMPTZ DEFAULT NOW()
);

-- Mocho: structured state entries
CREATE TABLE state_entries (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    category        TEXT NOT NULL CHECK (category IN (
                        'priority','project','constraint','assumption',
                        'open-question','preference')),
    title           TEXT NOT NULL,
    detail          TEXT NOT NULL,
    confidence      TEXT NOT NULL DEFAULT 'medium' CHECK (confidence IN ('high','medium','low')),
    source          TEXT NOT NULL DEFAULT 'user-entered' CHECK (source IN ('user-entered','inferred')),
    updated_at      TIMESTAMPTZ DEFAULT NOW()
);

-- State changes: audit trail + review queue
CREATE TABLE state_changes (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    change_type     TEXT NOT NULL CHECK (change_type IN ('added','updated','removed')),
    entry_title     TEXT NOT NULL,
    description     TEXT NOT NULL,
    target_table    TEXT,     -- 'vault_items' or 'state_entries' (NULL for legacy/seed data)
    target_id       UUID,    -- row being changed (NULL for 'added' type)
    payload         JSONB,   -- structured before/after: {"before": {...}, "after": {...}}
    accepted        BOOLEAN,  -- NULL = pending review
    session_id      UUID,     -- which session proposed this
    created_at      TIMESTAMPTZ DEFAULT NOW(),
    reviewed_at     TIMESTAMPTZ
);

-- Recommendations: bounded action proposals
CREATE TABLE recommendations (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    action          TEXT NOT NULL,
    rationale       TEXT NOT NULL,
    uncertainty     TEXT,
    relevance       TEXT NOT NULL DEFAULT 'high' CHECK (relevance IN ('high','medium')),
    status          TEXT NOT NULL DEFAULT 'pending' CHECK (status IN (
                        'pending','accepted','rejected','irrelevant')),
    session_id      UUID,     -- which session generated this
    created_at      TIMESTAMPTZ DEFAULT NOW()
);

-- Sessions: conversation history
CREATE TABLE sessions (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    title           TEXT,
    started_at      TIMESTAMPTZ DEFAULT NOW(),
    committed_at    TIMESTAMPTZ,
    summary         TEXT,     -- compressed session summary
    context_used    JSONB,    -- audit: which vault/state items were injected
    status          TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active','committed','archived'))
);

-- Session messages: individual turns
CREATE TABLE session_messages (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    session_id      UUID NOT NULL REFERENCES sessions(id) ON DELETE CASCADE,
    role            TEXT NOT NULL CHECK (role IN ('user','assistant','system')),
    content         TEXT NOT NULL,
    created_at      TIMESTAMPTZ DEFAULT NOW()
);

-- Indexes
CREATE INDEX idx_vault_category ON vault_items(category) WHERE NOT archived;
CREATE INDEX idx_vault_active ON vault_items(archived, updated_at DESC);
CREATE INDEX idx_state_category ON state_entries(category);
CREATE INDEX idx_changes_pending ON state_changes(accepted) WHERE accepted IS NULL;
CREATE INDEX idx_recs_pending ON recommendations(status) WHERE status = 'pending';
CREATE INDEX idx_session_messages ON session_messages(session_id, created_at);
```

**Deliverable**: Ghost database running with schema applied.

### 1.2 Python Backend (FastAPI)

**New directory**: `backend/` at repo root.

```
backend/
├── pyproject.toml          # Dependencies: fastapi, uvicorn, asyncpg, pydantic (NO openviking in Phase 1)
├── Dockerfile              # Production container
├── .env.example            # Ghost connection string, API key
├── app/
│   ├── main.py             # FastAPI app, lifespan, API key middleware
│   ├── config.py           # Settings from env (Ghost URL, API key)
│   ├── db.py               # asyncpg connection pool to Ghost Postgres
│   ├── models.py           # Pydantic models matching TypeScript types exactly
│   ├── routers/
│   │   ├── vault.py        # CRUD: GET/POST/PUT/DELETE /api/vault
│   │   ├── state.py        # CRUD: GET/POST/PUT/DELETE /api/state
│   │   ├── changes.py      # GET /api/changes, PATCH /api/changes/:id/review
│   │   ├── recommendations.py  # GET /api/recommendations, PATCH review
│   │   └── health.py       # GET /health (no auth required)
│   └── services/
│       ├── mojo.py         # Business logic: load full MojoState, persist changes
│       └── seed.py         # Seed demo data (migrate from getDefaultMojo())
```

**Note**: Session router is deferred to Phase 2. Schema for `sessions` and `session_messages` tables is created in Phase 1 but no endpoints are exposed.

**Security**: All endpoints except `/health` require `X-API-Key` header matching `ENCLIVIA_API_KEY` env var. Simple middleware — not full auth, but prevents open write surface.

**API contract** — mirrors current TypeScript types exactly:

```
GET    /api/mojo                    → Full MojoState (vault + state + changes + recommendations)
POST   /api/mojo/reset              → Reset to seed data, returns MojoState
GET    /api/vault                   → VaultItem[]
POST   /api/vault                   → Create VaultItem
PUT    /api/vault/:id               → Update VaultItem
DELETE /api/vault/:id               → Archive VaultItem (soft delete)
GET    /api/state                   → StateEntry[]
POST   /api/state                   → Create StateEntry
PUT    /api/state/:id               → Update StateEntry
DELETE /api/state/:id               → Remove StateEntry
GET    /api/changes                 → StateChange[] (filterable: ?pending=true)
PATCH  /api/changes/:id/review      → { accepted: boolean } → set reviewed_at
GET    /api/recommendations         → Recommendation[]
PATCH  /api/recommendations/:id     → { status: "accepted"|"rejected"|"irrelevant" }
GET    /health                      → { status: "ok", ghost: "connected" } (no auth required)
```

**Deferred to Phase 2** (schema exists, no endpoints):
```
POST   /api/sessions                → Create session
GET    /api/sessions                → List sessions
GET    /api/sessions/:id            → Session with messages
POST   /api/sessions/:id/messages   → Add message
POST   /api/sessions/:id/commit     → Commit session (triggers extraction)
```

**Auth**: All endpoints except `GET /health` require `X-API-Key` header.

**Browser access pattern**: Browser → Next.js `/api/mojo/*` routes → server-side `fetch()` to FastAPI. The browser NEVER calls FastAPI directly. Next.js API routes are thin proxies that forward the API key from a server-side env var.

**Deliverable**: Running FastAPI server connected to Ghost Postgres. Full CRUD. All existing Enclivia demo data seeded.

### 1.3 Next.js Proxy Routes

**New API routes** that proxy to FastAPI (browser never calls FastAPI directly):

```
src/app/api/mojo/route.ts           → GET  proxies to FastAPI GET /api/mojo
src/app/api/mojo/reset/route.ts     → POST proxies to FastAPI POST /api/mojo/reset
src/app/api/mojo/vault/[id]/route.ts → DELETE proxies to FastAPI DELETE /api/vault/:id
src/app/api/mojo/state/[id]/route.ts → DELETE proxies to FastAPI DELETE /api/state/:id
src/app/api/mojo/changes/[id]/route.ts → PATCH proxies to FastAPI PATCH /api/changes/:id/review
src/app/api/mojo/recommendations/[id]/route.ts → PATCH proxies to FastAPI PATCH /api/recommendations/:id
```

Each proxy route reads `ENCLIVIA_BACKEND_URL` and `ENCLIVIA_API_KEY` from server-side env vars (NOT `NEXT_PUBLIC_*`). The browser only calls same-origin `/api/mojo/*`.

### 1.4 Frontend Migration (mojo.ts → API calls)

**Changes to `src/lib/mojo.ts`:**
- `loadMojo()` → `async` fetch from `GET /api/mojo` (same origin, proxied)
- `saveMojo()` → removed. Replaced with granular API calls per mutation.
- `resetMojo()` → `POST /api/mojo/reset` (same origin, proxied)
- Add individual functions: `archiveVaultItem()`, `removeStateEntry()`, `reviewChange()`, `reviewRecommendation()`
- All calls are to same-origin `/api/mojo/*` — no CORS, no build-time env vars

**Changes to `src/components/EncliviaCockpit.tsx`:**
- `useEffect` mount → async load with `loading`/`error` states
- `persist()` callback → removed entirely, replaced with specific async handlers per mutation
- Sub-views receive action callbacks (`onArchive`, `onRemove`, `onReviewChange`, `onReviewRecommendation`) instead of `onUpdate: (m: MojoState) => void`
- On any API failure: refetch full state via `GET /api/mojo` instead of snapshot-based rollback (prevents race conditions on rapid clicks)
- Add minimal loading skeleton + error state UI (inline, no new files)

**Deliverable**: Enclivia cockpit works exactly as before, but data lives in Ghost Postgres. Refresh the page, clear the browser — state persists.

### 1.5 Deployment Configuration

```
docker-compose.yml
├── frontend    (Next.js, port 3000, proxies to backend internally)
├── backend     (FastAPI, port 8000, not exposed to browser)
└── (Ghost is managed — no container needed)
```

**Environment variables:**
```bash
# Ghost (backend only)
GHOST_DATABASE_URL=postgresql://ghost:***@enclivia-core.ghost.build/postgres

# API Key (shared secret between Next.js proxy and FastAPI)
ENCLIVIA_API_KEY=your-secret-key-here

# Next.js server-side only (NOT NEXT_PUBLIC_*)
ENCLIVIA_BACKEND_URL=http://backend:8000   # Docker internal network
# or http://localhost:8000 for local dev

# AWS Bedrock (Next.js server-side, for LLM calls)
AWS_ACCESS_KEY_ID=...
AWS_SECRET_ACCESS_KEY=...
AWS_REGION=us-east-1
```

**Note**: No `NEXT_PUBLIC_*` variables for the backend URL. The browser only calls same-origin Next.js routes. The Next.js server proxies to FastAPI using the internal Docker network hostname.

**Deliverable**: `docker-compose up` starts the full stack. One command.

---

## Phase 2: Intelligence — OpenViking Integration + Context Injection

**Goal**: The AI understands your situation. Sessions are context-aware. The core loop works.

### 2.1 OpenViking Service Layer

**Extend `backend/app/services/`:**

```
backend/app/services/
├── openviking_service.py   # Initialize OpenViking, configure embedding provider
├── context.py              # Context selection engine (the core innovation)
├── extraction.py           # State change proposal extraction from LLM output
└── memory.py               # Session memory extraction + deduplication
```

**OpenViking initialization:**
- Storage backend: Ghost Postgres (configure OpenViking to use the same Ghost DB)
- Embedding provider: configurable (OpenAI, Voyage, Jina — via OpenViking's pluggable system)
- VLM provider: Claude via AWS Bedrock (for L0/L1 summary generation)

**Index existing data:**
- On startup, sync vault_items and state_entries into OpenViking's virtual filesystem
- `viking://vault/goals/`, `viking://vault/constraints/`, etc.
- Each item gets L0 abstract, L1 overview, L2 full content
- Embeddings generated and stored in Ghost Postgres (pgvector)

**Deliverable**: All Enclivia context semantically indexed and retrievable.

### 2.2 Context Selection Engine

The core of the product. Implements the L0→L1→L2 cascade:

```python
# backend/app/services/context.py

async def select_context(query: str, session_id: str | None = None) -> ContextPacket:
    """
    Given a user's session prompt, select the most relevant context
    using OpenViking's hierarchical retrieval.

    Returns a ContextPacket with curated items at appropriate detail levels,
    ready for injection into the LLM system prompt.
    """

    # Step 1: Intent analysis
    # Use Haiku to decompose the query into facets
    # e.g., "compare compliance frameworks" → [compliance, decision-making, constraints, timeline]
    intents = await analyze_intent(query)

    # Step 2: L0 scan (cheap, broad)
    # Vector similarity search across all item abstracts
    # Returns top ~20 candidates with relevance scores
    candidates = await openviking.find(
        query=query,
        target_uri="viking://vault",
        limit=20,
        score_threshold=0.3
    )

    # Step 3: L1 drill (medium cost, focused)
    # Load overviews for top candidates
    # Re-rank based on intent facets
    overviews = []
    for candidate in candidates[:10]:
        overview = await openviking.overview(candidate.uri)
        overviews.append(overview)

    # Step 4: L2 load (expensive, precise)
    # Full content only for confirmed-relevant items
    # Typically 2-5 items
    relevant = rerank(overviews, intents)
    full_items = []
    for item in relevant[:5]:
        content = await openviking.read(item.uri)
        full_items.append(content)

    # Step 5: Also include active state entries (always relevant)
    active_state = await get_active_state()  # priorities, active projects

    # Step 6: Include recent accepted changes (what changed recently)
    recent_changes = await get_recent_changes(days=7)

    return ContextPacket(
        vault_items=full_items,
        state_summary=active_state,
        recent_changes=recent_changes,
        retrieval_trace=build_trace(candidates, overviews, relevant),  # audit trail
        token_estimate=estimate_tokens(full_items, active_state, recent_changes)
    )
```

**Context injection format** (system prompt addition):

```
## Your Current Understanding of This User

### Active Priorities
{priorities with confidence levels}

### Relevant Context (retrieved for this session)
{L2 content of selected vault items}

### Recent Changes
{accepted state changes from last 7 days}

### Standing Constraints
{constraint vault items, always included}

---
You are assisting with a personal strategic workspace. Ground your responses
in the context above. When you identify potential state changes (new assumptions,
priority shifts, resolved questions), output them as structured JSON at the end
of your response in a ```state-changes``` block.
```

**Deliverable**: Sessions are context-aware. The LLM knows the user's situation.

### 2.3 State Change Extraction

After LLM generates a response, extract proposed state changes:

```python
# backend/app/services/extraction.py

async def extract_proposals(
    session_id: str,
    assistant_message: str,
    context_used: ContextPacket
) -> list[StateChangeProposal]:
    """
    Parse structured state change proposals from LLM output.
    Falls back to LLM-based extraction if no structured block found.
    """

    # Try parsing ```state-changes``` JSON block from response
    proposals = parse_structured_block(assistant_message)

    if not proposals:
        # Fallback: ask Haiku to extract implicit state changes
        proposals = await extract_implicit_changes(
            assistant_message,
            context_used
        )

    # Write proposals to state_changes table (accepted = NULL = pending)
    for proposal in proposals:
        await db.execute(
            "INSERT INTO state_changes (change_type, entry_title, description, session_id) "
            "VALUES ($1, $2, $3, $4)",
            proposal.type, proposal.title, proposal.description, session_id
        )

    return proposals
```

**Deliverable**: After every session turn, proposed changes appear in the Review tab.

### 2.4 Session Commit + Memory Extraction

When user ends a session (or explicitly commits):

```python
# backend/app/services/memory.py

async def commit_session(session_id: str) -> CommitResult:
    """
    1. Compress conversation into summary
    2. Extract long-term memories via OpenViking
    3. Generate new recommendations based on session outcome
    4. Archive session
    """

    # Get all messages
    messages = await get_session_messages(session_id)

    # OpenViking session commit — extracts memories automatically
    ov_session = openviking.session(session_id)
    for msg in messages:
        await ov_session.add_message(role=msg.role, content=msg.content)
    commit_result = await ov_session.commit()

    # Generate new recommendations based on session
    new_recs = await generate_recommendations(
        session_summary=commit_result.summary,
        current_state=await get_active_state(),
        accepted_changes=await get_accepted_changes(session_id)
    )

    # Write recommendations to database
    for rec in new_recs:
        await db.execute(
            "INSERT INTO recommendations (action, rationale, uncertainty, relevance, session_id) "
            "VALUES ($1, $2, $3, $4, $5)",
            rec.action, rec.rationale, rec.uncertainty, rec.relevance, session_id
        )

    # Update session status
    await db.execute(
        "UPDATE sessions SET status = 'committed', committed_at = NOW(), summary = $1 "
        "WHERE id = $2",
        commit_result.summary, session_id
    )

    return CommitResult(
        memories_extracted=len(commit_result.memories),
        recommendations_generated=len(new_recs),
        summary=commit_result.summary
    )
```

**Deliverable**: The core loop is complete. Sessions → proposals → review → commit → memories → better future sessions.

### 2.5 Context Audit Trail

Every session records which context items were used:

```python
# Stored in sessions.context_used (JSONB):
{
    "retrieval_trace": {
        "query": "compare compliance frameworks for Q2",
        "intents": ["compliance", "decision-making", "constraints"],
        "l0_scanned": 47,
        "l1_loaded": 8,
        "l2_selected": 3,
        "items_used": [
            {"id": "uuid-1", "title": "EU-first regulatory strategy", "level": "L2", "score": 0.91},
            {"id": "uuid-2", "title": "Q2 budget constraint", "level": "L2", "score": 0.87},
            {"id": "uuid-3", "title": "Series A readiness timeline", "level": "L2", "score": 0.82}
        ]
    },
    "state_injected": ["priority-1", "project-2"],
    "token_usage": {
        "context_tokens": 3420,
        "total_vault_tokens_if_brute_force": 28700,
        "savings_pct": 88
    }
}
```

**Deliverable**: Full transparency into what the AI knew and why. Visible in session detail view.

### 2.6 Frontend: Session UI Enhancement

**New component or extension of EncliviaCockpit:**

```
Session View
├── Chat interface (user ↔ assistant messages)
├── Context sidebar (collapsible):
│   ├── "Context used" — which vault/state items were loaded
│   ├── Retrieval trace — L0/L1/L2 cascade visualization
│   └── Token savings indicator
├── Proposed changes (inline, after assistant response):
│   ├── Accept / Reject / Edit per change
│   └── Batch accept/reject
└── Session controls:
    ├── "Commit Session" button → triggers memory extraction
    └── Session summary (after commit)
```

**Deliverable**: Users can see what context the AI used, review proposals inline, and commit sessions.

---

## Phase 3: Polish — Fork-Based Review, Confidence Decay, Deployment

**Goal**: Production hardening. The trust layer is bulletproof. Deployment is one command.

### 3.1 Ghost Fork-Based Review (Advanced)

Replace simple `accepted` boolean with full fork workflow:

```
User starts session
  → ghost fork enclivia-core → enclivia-proposal-{session-id}
  → All proposed changes written to the fork
  → User reviews in Review tab
  → Accept all → ghost sql to apply changes to main, delete fork
  → Reject all → delete fork, zero impact
  → Partial accept → apply selected changes to main, delete fork
```

This means the production database is **never in an inconsistent state**. Proposed changes exist only on forks until approved.

**Implementation:**
- `backend/app/services/fork.py` — Ghost fork lifecycle management
- Use Ghost MCP tools or CLI subprocess calls
- Fork creation on session start, cleanup on commit/reject

**Deliverable**: Atomic, reviewable state transitions backed by database forks.

### 3.2 Confidence Decay + Staleness Detection

State entries and vault items lose confidence over time:

```python
# backend/app/services/decay.py

async def run_confidence_decay():
    """
    Periodic job: flag stale entries for review.
    - State entries not updated in 30 days: confidence -= 1 level
    - Vault items not referenced in 60 days: flagged as "stale"
    - Generates StateChange proposals for user review
    """

    stale_entries = await db.fetch("""
        SELECT * FROM state_entries
        WHERE updated_at < NOW() - INTERVAL '30 days'
        AND confidence != 'low'
    """)

    for entry in stale_entries:
        await db.execute(
            "INSERT INTO state_changes (change_type, entry_title, description) "
            "VALUES ('updated', $1, $2)",
            entry['title'],
            f"Confidence decay: '{entry['confidence']}' → lower. "
            f"Last updated {entry['updated_at'].isoformat()}. Still accurate?"
        )
```

**Deliverable**: Context doesn't silently rot. Staleness is surfaced for review.

### 3.3 Recommendation Engine Enhancement

Recommendations become context-grounded:

```python
async def generate_recommendations(
    current_state: list[StateEntry],
    recent_changes: list[StateChange],
    session_summary: str | None = None
) -> list[Recommendation]:
    """
    Generate 2-5 bounded recommendations grounded in current state.
    Each must have: action, rationale, uncertainty signal, relevance.
    """

    # Build context for recommendation generation
    context = format_state_for_llm(current_state, recent_changes)

    prompt = f"""
    Based on the user's current state and recent changes, suggest 2-5
    specific next actions. Each must include:
    - action: What to do (specific, not vague)
    - rationale: Why this matters given current state
    - uncertainty: What you're not sure about
    - relevance: high or medium

    Constraints:
    - Never suggest actions outside the user's stated goals
    - Flag tradeoffs explicitly
    - If uncertain, say so — don't fabricate confidence

    Current state:
    {context}

    Recent session summary:
    {session_summary or "No recent session"}
    """

    return await claudeJSON(prompt, model="sonnet")
```

**Deliverable**: Recommendations that actually reflect the user's situation.

### 3.4 Production Deployment

**Docker Compose (production):**

```yaml
version: "3.8"
services:
  frontend:
    build: .
    ports: ["3000:3000"]
    environment:
      - NEXT_PUBLIC_API_URL=http://backend:8000
    depends_on: [backend]

  backend:
    build: ./backend
    ports: ["8000:8000"]
    environment:
      - GHOST_DATABASE_URL=${GHOST_DATABASE_URL}
      - AWS_ACCESS_KEY_ID=${AWS_ACCESS_KEY_ID}
      - AWS_SECRET_ACCESS_KEY=${AWS_SECRET_ACCESS_KEY}
      - AWS_REGION=${AWS_REGION}
      - OPENVIKING_EMBEDDING_PROVIDER=${OPENVIKING_EMBEDDING_PROVIDER}
      - OPENVIKING_EMBEDDING_MODEL=${OPENVIKING_EMBEDDING_MODEL}
      - OPENVIKING_EMBEDDING_API_KEY=${OPENVIKING_EMBEDDING_API_KEY}
    healthcheck:
      test: ["CMD", "curl", "-f", "http://localhost:8000/health"]
      interval: 30s
      retries: 3
```

**Health check endpoint verifies:**
- Ghost Postgres connection
- OpenViking service ready
- Embedding model reachable
- AWS Bedrock credentials valid

**Deliverable**: `docker-compose up` in any environment. Production-ready.

### 3.5 Data Migration & Seed Script

```python
# backend/app/services/seed.py

async def seed_enclivia_defaults():
    """
    Migrate the existing getDefaultMojo() demo data from TypeScript
    into Ghost Postgres. Runs once on first startup.
    """

    # Check if already seeded
    count = await db.fetchval("SELECT COUNT(*) FROM vault_items")
    if count > 0:
        return

    # Vault items from current getDefaultMojo()
    vault_items = [
        {"category": "goal", "title": "Build personal context management system", ...},
        {"category": "constraint", "title": "Minimal data exposure principle", ...},
        # ... all 8 items from current seed data
    ]

    # State entries
    state_entries = [
        {"category": "priority", "title": "Architecture alignment", ...},
        # ... all 7 entries from current seed data
    ]

    # Insert all
    for item in vault_items:
        await db.execute("INSERT INTO vault_items ...")
    for entry in state_entries:
        await db.execute("INSERT INTO state_entries ...")

    # Trigger OpenViking indexing
    await index_all_items()
```

**Deliverable**: First run auto-seeds with Enclivia demo data. Clean slate available via reset endpoint.

---

## Phase Summary

| Phase | What You Get | Dependencies |
|-------|-------------|--------------|
| **Phase 1** | Real persistence. Cockpit backed by Ghost Postgres via Python API. Deployment-ready with Docker. | Ghost account, AWS creds |
| **Phase 2** | Context-aware sessions. L0→L1→L2 retrieval. State change proposals. Memory extraction. Audit trail. The core loop works. | Phase 1 + embedding API key |
| **Phase 3** | Fork-based review. Confidence decay. Enhanced recommendations. Production hardening. | Phase 2 |

---

## File Impact Map

### New Files
```
backend/                          # NEW — entire Python backend
├── pyproject.toml
├── Dockerfile
├── schema.sql
├── .env.example
├── app/
│   ├── __init__.py
│   ├── main.py                   # FastAPI app, lifespan, API key middleware
│   ├── config.py
│   ├── db.py
│   ├── models.py
│   ├── routers/
│   │   ├── __init__.py
│   │   ├── vault.py
│   │   ├── state.py
│   │   ├── changes.py
│   │   ├── recommendations.py
│   │   └── health.py
│   └── services/
│       ├── __init__.py
│       ├── mojo.py
│       ├── seed.py
│       ├── openviking_service.py   # Phase 2
│       ├── context.py              # Phase 2
│       ├── extraction.py           # Phase 2
│       ├── memory.py               # Phase 2
│       ├── fork.py                 # Phase 3
│       ├── decay.py                # Phase 3
│       └── recommendations.py      # Phase 3
src/app/api/mojo/                   # NEW — Next.js proxy routes to FastAPI
├── route.ts                        # GET /api/mojo → FastAPI
├── reset/route.ts                  # POST /api/mojo/reset → FastAPI
├── vault/[id]/route.ts             # DELETE → FastAPI
├── state/[id]/route.ts             # DELETE → FastAPI
├── changes/[id]/route.ts           # PATCH → FastAPI
└── recommendations/[id]/route.ts   # PATCH → FastAPI
docker-compose.yml                  # NEW — full stack orchestration
Dockerfile                          # NEW — Next.js frontend container
```

### Modified Files
```
src/lib/mojo.ts                    # localStorage → async API calls (same-origin /api/mojo/*)
src/components/EncliviaCockpit.tsx  # Async loading, granular mutations, refetch-on-error
next.config.ts                     # Add output: "standalone"
.env.example                       # Add Ghost + backend + API key vars
```

### Unchanged Files
```
src/lib/claude.ts                  # Already on Bedrock — no changes
src/lib/prompts.ts                 # System prompts enhanced in Phase 2 (additive)
src/engine/*                       # Tool generation pipeline untouched
src/components/CommandBar.tsx       # Untouched
src/components/ToolWindow.tsx       # Untouched
src/components/EmptyState.tsx       # Untouched
src/skeletons/*                    # All 63 skeletons untouched
```

---

## Open Design Questions (to resolve during implementation)

1. **Embedding provider choice**: OpenAI `text-embedding-3-small` is cheapest and well-supported by OpenViking. Voyage and Jina offer better retrieval quality. Decision deferred to Phase 2 start.

2. **OpenViking storage mode**: Embedded (same process as FastAPI) vs. separate server. Embedded is simpler for single-user. Start embedded, separate later if needed. Note: OpenViking does NOT natively support Postgres as storage — it uses its own file-based/vector storage. Ghost Postgres stores Enclivia's structured data; OpenViking maintains its own semantic index synced from Ghost data.

3. **Session streaming**: Currently `claudeStream()` returns a ReadableStream consumed by the frontend. With context injection, the backend needs to intercept the stream to extract state change proposals. Options: (a) dual-pass (stream to user, then extract), (b) structured output appended after stream ends, (c) parallel extraction on commit. Decision deferred to Phase 2.

4. **Ghost fork granularity**: Fork per session vs. fork per review batch. Speculative — Ghost forks may involve compute spin-up that makes them too slow for per-click review. Validate Ghost fork latency before committing to this pattern. Decision deferred to Phase 3.

5. **Offline/local fallback**: Not planned. Enclivia requires LLM calls (network) anyway. Backend outage = show error state, not fall back to localStorage.
