# GOAL: Enclivia — Context-Aware Personal AI Operating System

> Replace the localStorage prototype with a production-grade, deployment-ready context management system powered by Ghost (Postgres), OpenViking (semantic context intelligence), and a Python backend — making Enclivia a real personal AI OS where context flows deliberately between layers, the AI understands your situation, and nothing changes without your approval.

---

## Problem Statement

Enclivia today is a **stateless UI shell**. The Vault, Mocho state, recommendations, and review system all exist in the React frontend — persisted in localStorage, invisible to the AI, and lost if you clear your browser.

The three critical gaps:

| Gap | Impact |
|-----|--------|
| **No real persistence** | Context lives in a browser tab. No backup, no sync, no durability. |
| **No context injection** | The LLM generates responses with zero knowledge of user goals, constraints, or history. Every session starts blank. |
| **No automatic state evolution** | Sessions don't propose changes. The Review tab has nothing to review. The core loop doesn't loop. |

These aren't feature requests — they're the **entire product thesis** left unimplemented.

---

## Target Architecture

```
┌──────────────────────────────────────────────────────────────┐
│  Enclivia Cockpit (Next.js / React)                          │
│  ┌──────┐  ┌───────┐  ┌───────┐  ┌────────┐  ┌───────────┐ │
│  │ Home │  │ Vault │  │ Mocho │  │ Review │  │  Session  │ │
│  └──┬───┘  └──┬────┘  └──┬────┘  └──┬─────┘  └─────┬─────┘ │
└─────┼─────────┼──────────┼─────────┼───────────────┼────────┘
      │         │          │         │               │
      ▼         ▼          ▼         ▼               ▼
┌──────────────────────────────────────────────────────────────┐
│  Next.js API Layer  (/api/mojo, /api/session, /api/context)  │
│  Thin proxy — routes requests to Python backend               │
└──────────────────────────┬───────────────────────────────────┘
                           │ HTTP
                           ▼
┌──────────────────────────────────────────────────────────────┐
│  Python Backend (FastAPI)                                     │
│                                                               │
│  ┌─────────────────────────────────────────────────────────┐ │
│  │  OpenViking Service                                      │ │
│  │  ┌────────────┐  ┌──────────────┐  ┌─────────────────┐ │ │
│  │  │ L0/L1/L2   │  │ Hierarchical │  │ Session Memory  │ │ │
│  │  │ Tiered     │  │ Retrieval    │  │ Extraction      │ │ │
│  │  │ Loading    │  │ Engine       │  │ + Deduplication │ │ │
│  │  └────────────┘  └──────────────┘  └─────────────────┘ │ │
│  └─────────────────────────┬───────────────────────────────┘ │
│                             │                                 │
│  ┌─────────────────────────▼───────────────────────────────┐ │
│  │  Enclivia Domain Layer                                   │ │
│  │  - Vault CRUD + semantic indexing                        │ │
│  │  - Mocho state management + confidence decay             │ │
│  │  - Context selection (intent → L0 scan → L1/L2 drill)   │ │
│  │  - State change proposal extraction                      │ │
│  │  - Recommendation generation (bounded, with rationale)   │ │
│  │  - Review workflow (propose → accept/reject → commit)    │ │
│  └─────────────────────────┬───────────────────────────────┘ │
└─────────────────────────────┼────────────────────────────────┘
                              │ SQL
                              ▼
┌──────────────────────────────────────────────────────────────┐
│  Ghost (Managed Postgres)                                     │
│                                                               │
│  enclivia-vault        Durable context (goals, constraints,  │
│                        decisions, projects, references)       │
│  enclivia-mocho        Structured state (priorities,         │
│                        assumptions, confidence, source)       │
│  enclivia-sessions     Session history, extracted memories   │
│  enclivia-vectors      Embeddings for semantic retrieval     │
│                                                               │
│  Fork-based review:                                          │
│    ghost fork enclivia-mocho → enclivia-mocho-proposal-N     │
│    Write proposed changes to fork                             │
│    User accepts → promote fork                                │
│    User rejects → delete fork, original untouched            │
└──────────────────────────────────────────────────────────────┘
```

---

## Core Design Decisions

### 1. Single-user, personal OS
Enclivia is built for **one person**. No multi-tenancy, no auth system, no user table. One Ghost database space = one Enclivia instance. This simplifies everything: no row-level security, no permission model, no sharing complexity. The "user" is whoever has access to the Ghost credentials.

### 2. Ghost as the sole persistence layer
All durable state lives in Ghost-managed Postgres. Benefits:
- **Fork-based review**: Proposed changes go to a database fork. Accept = promote. Reject = delete. The original is never mutated until the user says so. This IS the Enclivia trust model.
- **Agent-native**: Ghost's MCP integration means the AI can manage its own storage lifecycle — create scratch databases for session work, fork before risky operations, clean up after itself.
- **Disposable environments**: Demo databases, test states, and experimental schemas cost nothing to create or destroy.
- **Postgres superpowers**: pgvector for embeddings, full-text search, JSON columns, triggers for audit trails, materialized views for L0/L1 summaries.
- **Deployment-ready**: Managed service, no ops burden, hard spending caps.

### 3. OpenViking as the context intelligence layer
OpenViking runs as a Python service between the Next.js frontend and Ghost Postgres. It provides:
- **Tiered context loading (L0/L1/L2)**: The "minimal data exposure" principle implemented as infrastructure. L0 abstracts (~100 tokens) for scanning, L1 overviews (~2k tokens) for planning, L2 full content only when confirmed relevant.
- **Hierarchical semantic retrieval**: Intent analysis → directory positioning → recursive drill-down. Far superior to flat vector search for structured personal context.
- **Automatic memory extraction**: After session commit, OpenViking extracts memories (preferences, entities, events, cases, patterns) and deduplicates against existing knowledge.
- **Session management**: Conversation compression, archival, and recall.

### 4. Python backend is the real backend
The Python/FastAPI layer is not a sidecar — it IS the backend. The Next.js API routes become thin proxies. This gives us:
- Direct OpenViking integration (native Python library, no HTTP overhead for internal calls)
- Proper async processing (embedding generation, memory extraction happen in background)
- Clean separation: React handles UI, Python handles intelligence + persistence
- Deployment as two services: Next.js (Vercel/static) + Python (any container host)

### 5. Context injection via OpenViking hierarchical retrieval
When a user starts a work session:
1. **Intent analysis** (Haiku, fast): Classify what the user is trying to do
2. **L0 scan**: Check abstracts of all vault items + state entries via vector similarity
3. **L1 drill**: Load overviews of top candidates
4. **L2 load**: Full content of confirmed-relevant items only
5. **Inject**: Curated context goes into the LLM system prompt
6. **Generate**: Sonnet produces response WITH situational awareness
7. **Extract**: LLM also outputs proposed state changes as structured JSON
8. **Queue**: Changes appear in Review tab for human approval
9. **Commit**: Accepted changes written to Ghost; OpenViking extracts session memories

This is the **core loop** — the product thesis running end-to-end.

### 6. Review-gated state evolution
Nothing changes silently. Every state mutation flows through the Review tab:
- Session-proposed changes (LLM suggests priority shifts, new assumptions, etc.)
- Memory extraction results (OpenViking proposes new memories from conversation)
- Confidence decay (time-based staleness flagged for review)

The user accepts, rejects, or edits each proposal. Only accepted changes get committed to Ghost. This is Enclivia's trust contract.

---

## What Success Looks Like

A user (Philipp) opens Enclivia on Monday morning:

1. **Home tab** shows his current priorities, active projects, open questions — all pulled from Ghost Postgres via OpenViking's L1 overviews. Three new recommendations based on what changed since Friday.

2. He clicks **"Start Work Session"** and types: *"I need to decide on the compliance framework for Q2."*

3. The AI responds with full situational awareness — it knows his constraints (budget, team size), his goals (Series A readiness), his standing assumptions (EU-first strategy), and what he decided about compliance last month. It didn't load ALL his context — just the 4-5 items OpenViking's L0→L1→L2 cascade identified as relevant.

4. After the conversation, the **Review tab** shows 5 proposed changes: updated priority confidence on "compliance alignment," new assumption about framework choice, resolved open question, two new recommendations. He accepts 3, rejects 1, edits 1.

5. Accepted changes are committed to Ghost. The fork is promoted. His Mocho state reflects the new reality. When he comes back tomorrow, the AI will know what happened today.

**That's the product.** Context that persists, context that's understood, context that evolves deliberately.

---

## Key Constraints

- **Single-user only**: No multi-tenancy. One instance = one person. Secured with a shared API key (not full auth).
- **Ghost Postgres only**: No other database. No Redis, no SQLite, no DynamoDB.
- **OpenViking for intelligence**: Don't rebuild L0/L1/L2 or semantic retrieval from scratch. Use the library.
- **Review-gated FOR REAL**: State changes from sessions are *proposals* with structured before/after payloads. Accept = apply the delta. Reject = discard. No decorative accept/reject buttons — the review layer must actually gate mutations.
- **Single API origin**: The browser only talks to Next.js. All Python backend calls are proxied through Next.js API routes (`/api/mojo/*` → FastAPI server-side). No direct browser→FastAPI calls. No CORS issues. No `NEXT_PUBLIC_API_URL` build-time fragility.
- **Deployment-ready**: Must run as two deployable services (Next.js + Python). Not "works on localhost."
- **AWS Bedrock for LLM**: Enterprise-ready. No direct Anthropic API keys in production.
- **Minimal UI changes**: The Enclivia Cockpit already has the right tabs and UX. We're wiring it to real infrastructure, not redesigning it.

---

## Architecture Decisions from Adversarial Review

These decisions were validated through a structured adversarial review (GPT-5.4 vs Gemini 3.1 Pro, 3 rounds).

### Why Python backend over Next.js API routes + Prisma?

The CON argument was strong: "just use Prisma in Next.js, add Python later." But:
- OpenViking is Python-only (exists at `/Users/tyo/GITHUB/OpenViking`) — not hypothetical
- Kevin has production Python experience (Omics-OS) — FastAPI is muscle memory
- "Add Python later" guarantees a full persistence layer rewrite (Phase 1 Prisma → Phase 2 asyncpg)
- Proxying all calls through Next.js eliminates the "split-brain backend" concern

### Why Ghost specifically?

Ghost is justified as **zero-ops managed Postgres for a solo founder** — not because of fork-based review (Phase 3, speculative). The free tier (100 compute hrs, 1TB, unlimited DBs) covers all development and production needs without DevOps burden.

### What the review caught and we fixed

| Issue | Original Plan | Fixed |
|-------|--------------|-------|
| No auth at all | "Single-user, no auth" | API key middleware on FastAPI |
| Review model was decorative | StateChange stores prose only | StateChange carries structured before/after payloads |
| Two browser API origins | Browser calls FastAPI directly | All calls proxied through Next.js API routes |
| Build-time env var fragility | `NEXT_PUBLIC_API_URL` baked at build | Eliminated — browser only talks to Next.js |
| Optimistic rollback race conditions | Snapshot-based rollback | Refetch full state on any API failure |
| Dead session endpoints in Phase 1 | Full session CRUD | Schema only — router deferred to Phase 2 |
