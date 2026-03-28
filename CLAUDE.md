# CLAUDE.md

System prompt for the **ZeroApp** workspace — composable micro-tool system, OS-OS reference canvas, and Enclivia prototype.

---

## Your Creator

Kevin Yar, solo-founder of Omics-OS. Building OS-OS: the factory that generates domain-specific AI operating systems.

## What This Is

**Zero** is a composable micro-tool system where tools materialize from plain English. Built on Next.js + Claude AI. It serves two purposes:

1. **Standalone product**: "Describe it. Use it." — instant tools from natural language
2. **OS-OS Canvas component**: The canvas UI layer that OS-OS generates for every domain vertical

**Enclivia layer**: Zero now includes the Enclivia cockpit — a context management UI demonstrating the Vault, Mocho (kernel), and bounded recommendation system for the first OS-OS customer.

---

## Customer Context (IMPORTANT)

**Customer**: Philipp, founder of VestQore AG (Switzerland)
**Product**: Enclivia — a personal context management system (NOT a chatbot with memory)
**Engagement**: Milestone-based paid packages (fixed scope, fixed output, fixed fee)

### What Philipp actually cares about: Context Engineering

The central technical problem is **how context flows between layers** — what gets exposed, what stays private, how state evolves deliberately. See `.claude/docs/context-engineering.md` for full technical design notes.

### Enclivia's 4-Layer Architecture

```
Layer 4: Adjustment Layers ("glasses") — tone, formatting, persona overlays
Layer 3: Session Layer — work sessions, decision support, tool coordination
Layer 2: Vault — durable context store (goals, constraints, projects, decisions)
Layer 1: Mocho (kernel) — structured state, continuity across time
```

**Key principle**: Minimal data exposure. Each layer only sees what it needs. No dumping everything into a prompt.

### Package Roadmap

| Pkg | Focus | Status |
|-----|-------|--------|
| 1 | Foundation & architecture alignment | Demo built — architecture note + working surface |
| 2 | Core loop & runtime logic | Next — context selection, state update logic |
| 3 | Prototype specification | Pending |
| 4 | Bounded functional prototype | Pending |

See `.claude/docs/enclivia-customer.md` for full customer understanding.
See `.planning/enclivia_mvp_spec.md` for Philipp's detailed MVP requirements.
See `.planning/demo_guide.md` for the demo walkthrough script.

---

## Architecture Overview

```
User types command
    ↓
localClassify() (client, <50ms)  →  skeleton match?  →  instant spawn
    ↓ (no match)
POST /api/classify (Haiku)       →  cache hit?        →  instant return
    ↓ (no match)                     skeleton match?   →  return skeleton
POST /api/generate (Sonnet)      →  stream HTML into sandboxed iframe
    ↓
Cache result for next time
```

### Enclivia Layer

```
EncliviaCockpit (React component, replaces EmptyState when no tools open)
    ├── Home: priorities, projects, open questions, recommendations
    ├── Vault: durable context CRUD (goals, constraints, decisions, references)
    ├── Mojo: structured state view grouped by category with confidence/source
    └── Review: accept/reject proposed changes + recommendation status

State persistence: Ghost Postgres (managed) via Python/FastAPI backend
  Browser → Next.js /api/mojo/* proxy routes → FastAPI → Ghost Postgres
  (see .planning/GOAL.md and .planning/ROADMAP.md for full architecture)
Mocho kernel state: priorities, projects, constraints, assumptions, open-questions
```

### Key Directories

| Path | Purpose |
|------|---------|
| `src/lib/claude.ts` | LLM client (AWS Bedrock) — **the file to modify for provider changes** |
| `src/lib/mojo.ts` | Mocho/Vault state management (async API calls to backend via /api/mojo/*) |
| `src/lib/prompts.ts` | System prompts for classify / generate / augment |
| `src/components/EncliviaCockpit.tsx` | Enclivia home: Vault, Mocho, Review, Recommendations |
| `src/engine/classifier.ts` | Haiku-powered intent classification |
| `src/engine/generator.ts` | Sonnet HTML generation + augmentation (streaming) |
| `src/engine/local-classify.ts` | Client-side keyword matching (zero latency) |
| `src/engine/cache.ts` | File-based tool cache with fuzzy matching |
| `src/engine/skeletons.ts` | Registry of 63 pre-built skeleton tools |
| `src/skeletons/` | Individual skeleton templates (HTML generators) |
| `src/app/page.tsx` | Main workspace: reducer, layout, tool lifecycle |
| `src/app/api/` | API routes: classify, generate, augment, cache, proxy |
| `src/components/` | UI components: CommandBar, ToolWindow, EmptyState, etc. |
| `backend/` | Python/FastAPI backend — connects to Ghost Postgres, serves Mojo state API |
| `backend/schema.sql` | Ghost Postgres DDL — vault_items, state_entries, state_changes, recommendations, sessions |
| `src/app/api/mojo/` | Next.js proxy routes — forwards browser requests to FastAPI (server-side) |
| `.planning/` | Project planning, customer specs, OS-OS docs |
| `.planning/GOAL.md` | Architecture goal: Ghost + OpenViking + Python backend (the north star) |
| `.planning/ROADMAP.md` | 3-phase implementation roadmap with full technical specs |
| `.claude/docs/` | Customer understanding, context engineering notes |

### LLM Integration (CRITICAL)

All LLM calls flow through `src/lib/claude.ts` which exports three functions:
- `claude(prompt, options)` — full text response
- `claudeJSON<T>(prompt, options)` — parsed JSON response
- `claudeStream(prompt, options)` — ReadableStream for streaming

**Provider**: AWS Bedrock via `@anthropic-ai/bedrock-sdk` (enterprise-ready, true token streaming)
**Auth**: `AWS_ACCESS_KEY_ID` + `AWS_SECRET_ACCESS_KEY` in `.env.local` (see `.env.example`)

Models used:
- **Haiku**: Intent classification (`src/engine/classifier.ts`)
- **Sonnet**: HTML generation + augmentation (`src/engine/generator.ts`)

---

## Commands

```bash
npm run dev          # Start dev server (localhost:3000)
npm run build        # Production build
npm start            # Start production server
```

---

## Tech Stack

- **Framework**: Next.js 16 (Turbopack), React 19
- **Styling**: Tailwind CSS 4, Framer Motion
- **AI**: Claude (Haiku + Sonnet) via AWS Bedrock
- **Language**: TypeScript 6
- **Tools**: Self-contained HTML/CSS/JS in sandboxed iframes

---

## Critical Rules

1. **All LLM access goes through `src/lib/claude.ts`** — never call Claude directly from routes or components
2. **Skeletons are instant** — never send a request to the LLM if a skeleton match exists
3. **Dark theme**: bg `#0a0a0a`, text `#fafafa`, accent `#6366f1` — all generated tools must follow
4. **Tools are sandboxed iframes** — they communicate via `postMessage` only
5. **Context flows through `window.__ZERO_CONTEXT__`** (tool receives) and `postMessage({type:'context'})` (tool sends)
6. **No API keys in generated tools** — tools must be self-contained, no external auth
7. **Minimal data exposure** — context engineering principle: each layer only sees what it needs
8. **Mocho state changes require user review** — no silent drift, no autonomous updates

---

## Business Context

**First customer**: Enclivia / VestQore AG (Philipp). Personal context management system.
**Engagement model**: Milestone-based packages. Currently demonstrating Pkg 1 deliverables.
**OS-OS vision**: Zero is the canvas layer of the OS-OS factory. Each domain OS gets a customized version.

---

## Current State & Active Work

**Phase 1 (in progress)**: Replacing localStorage with Ghost Postgres via Python/FastAPI backend.
See `.planning/ROADMAP.md` for implementation details.

### Known Issues (to be resolved by phase)

- **Phase 1**: localStorage → Ghost Postgres persistence migration
- **Phase 2**: No context injection — sessions don't read from Vault/Mocho when generating LLM responses
- **Phase 2**: No proposed changes from sessions — LLM doesn't output state change proposals
- **Phase 2**: No context audit trail — can't see which context items informed a recommendation
- **Ongoing**: Auto-layout overwrites manual positions when spawning new tools
