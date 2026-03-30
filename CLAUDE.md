# CLAUDE.md

System prompt for the **ZeroApp** workspace -- composable micro-tool system, OS-OS reference canvas, and Enclivia cockpit.

---

## Your Creator

Kevin Yar, solo-founder of Omics-OS. Building OS-OS: the factory that generates domain-specific AI operating systems.

## What This Is

**Zero** is a composable micro-tool system where tools materialize from plain English. Built on Next.js + Claude AI. It serves two purposes:

1. **Standalone product**: "Describe it. Use it." -- instant tools from natural language
2. **OS-OS Canvas component**: The canvas UI layer that OS-OS generates for every domain vertical

**Enclivia layer**: Zero includes the Enclivia cockpit -- a context management UI with Vault, Mocho (kernel), bounded recommendation system, streaming chat sessions, D3 context visualizations, and a glass-styled dock.

---

## Customer Context (IMPORTANT)

**Customer**: Philipp, founder of VestQore AG (Switzerland)
**Product**: Enclivia -- a personal context management system (NOT a chatbot with memory)
**Engagement**: Milestone-based paid packages (fixed scope, fixed output, fixed fee)

### What Philipp cares about: Context Engineering

The central technical problem is **how context flows between layers** -- what gets exposed, what stays private, how state evolves deliberately. See `.claude/docs/context-engineering.md` for full design notes.

### Enclivia's 4-Layer Architecture

```
Layer 4: Adjustment Layers ("glasses") -- tone, formatting, persona overlays
Layer 3: Session Layer -- work sessions, decision support, tool coordination
Layer 2: Vault -- durable context store (goals, constraints, projects, decisions)
Layer 1: Mocho (kernel) -- structured state, continuity across time
```

**Key principle**: Minimal data exposure. Each layer only sees what it needs.

### Package Roadmap

| Pkg | Focus | Status |
|-----|-------|--------|
| 1 | Foundation & architecture alignment | Demo built |
| 2 | Core loop & runtime logic | In progress |
| 3 | Prototype specification | Pending |
| 4 | Bounded functional prototype | Pending |

See `.claude/docs/enclivia-customer.md` for full customer understanding.
See `.planning/enclivia_mvp_spec.md` for Philipp's detailed MVP requirements.

---

## Architecture Overview

### Tool Materialization Pipeline

```
User types command
    |
localClassify() (client, <50ms)  ->  skeleton match?  ->  instant spawn
    | (no match)
POST /api/classify (Haiku)       ->  cache hit?        ->  instant return
    | (no match)                     skeleton match?   ->  return skeleton
POST /api/generate (Sonnet)      ->  stream HTML into sandboxed iframe
    |
Cache result for next time
```

### Enclivia Layer

```
EncliviaCockpit (React component, replaces EmptyState when no tools open)
    |-- Home: priorities, projects, open questions, recommendations, staleness alerts
    |-- Vault: durable context CRUD (goals, constraints, decisions, references)
    |-- Mocho: structured state view grouped by category with confidence/source
    |-- Context: D3 treemap (primary) / sunburst (secondary) visualization
    |-- Review: accept/reject proposed changes + recommendation status + rollback
    |-- History: committed session browser
    |-- Session: @assistant-ui/react chat with SSE streaming proxy + commit flow

State persistence: Ghost Postgres via Python/FastAPI backend
  Browser -> Next.js /api/mojo/* proxy routes -> FastAPI -> Ghost Postgres
  Browser -> /api/chat/stream -> FastAPI SSE -> DataStream transform -> @assistant-ui/react
```

### Streaming Architecture

The chat uses a **Next.js streaming proxy** pattern:
1. `@assistant-ui/react` sends messages to `/api/chat/stream`
2. The route forwards to FastAPI which returns SSE (`data: <payload>\n\n`)
3. `createSSEToDataStreamTransform()` in `src/lib/stream-utils.ts` converts SSE to Vercel AI SDK DataStream protocol
4. Text chunks become `0:"text"`, state changes become `2:[{...}]`, errors become `3:"msg"`
5. The runtime renders the stream with inline `StateChangeCard` components

### Key Directories

| Path | Purpose |
|------|---------|
| `src/lib/claude.ts` | LLM client (AWS Bedrock) -- **the file to modify for provider changes** |
| `src/lib/mojo.ts` | Mocho/Vault state management (async API calls to backend via /api/mojo/*) |
| `src/lib/backend.ts` | `backendFetch()` helper -- adds ENCLIVIA_API_KEY header, resolves ENCLIVIA_BACKEND_URL |
| `src/lib/stream-utils.ts` | SSE-to-DataStream transform for chat streaming |
| `src/lib/viz-utils.ts` | D3 data transforms: `mojoToTreemap()`, `getNodeColor()`, `getNodeOpacity()` |
| `src/lib/prompts.ts` | System prompts for classify / generate / augment |
| `src/components/EncliviaDock.tsx` | Glass dock: 7 items, 56px size, monochrome luminance, indigo active |
| `src/components/EncliviaCockpit.tsx` | All cockpit views: Home, Vault, Mocho, Context, Review, History |
| `src/components/SessionView.tsx` | Chat session with context sidebar, audit panel, commit button |
| `src/components/ContextTreemap.tsx` | D3 treemap with drill-down, tooltips, breadcrumb navigation |
| `src/components/ContextSunburst.tsx` | D3 sunburst alternative visualization |
| `src/components/chat/EncliviaRuntimeProvider.tsx` | @assistant-ui/react runtime setup |
| `src/components/chat/Thread.tsx` | Chat thread UI |
| `src/components/chat/StateChangeCard.tsx` | Inline state change card in chat messages |
| `src/app/api/chat/stream/route.ts` | SSE-to-DataStream streaming proxy |
| `src/app/api/mojo/` | Next.js proxy routes to FastAPI |
| `src/engine/classifier.ts` | Haiku-powered intent classification |
| `src/engine/generator.ts` | Sonnet HTML generation + augmentation (streaming) |
| `src/engine/local-classify.ts` | Client-side keyword matching (zero latency) |
| `src/engine/cache.ts` | File-based tool cache with fuzzy matching |
| `src/engine/skeletons.ts` | Registry of 63 pre-built skeleton tools |
| `src/skeletons/` | Individual skeleton templates (HTML generators) |
| `src/app/page.tsx` | Main workspace: reducer, layout, tool lifecycle |
| `src/app/api/` | API routes: classify, generate, augment, cache, proxy |
| `backend/` | Python/FastAPI backend -- Ghost Postgres, Mojo state API |
| `backend/schema.sql` | DDL: vault_items, state_entries, state_changes, recommendations, sessions |
| `.planning/` | Project planning, customer specs, OS-OS docs |
| `.claude/docs/` | Customer understanding, context engineering notes |

### LLM Integration (CRITICAL)

All LLM calls flow through `src/lib/claude.ts` which exports three functions:
- `claude(prompt, options)` -- full text response
- `claudeJSON<T>(prompt, options)` -- parsed JSON response
- `claudeStream(prompt, options)` -- ReadableStream for streaming

**Provider**: AWS Bedrock via `@anthropic-ai/bedrock-sdk` (enterprise-ready, true token streaming)
**Auth**: `AWS_ACCESS_KEY_ID` + `AWS_SECRET_ACCESS_KEY` in `.env.local` (see `.env.example`)

Models used:
- **Haiku**: Intent classification (`src/engine/classifier.ts`)
- **Sonnet**: HTML generation + augmentation (`src/engine/generator.ts`)

---

## Commands

```bash
npm run dev          # Start dev server (localhost:3000)
npm run build        # Production build (standalone output)
npm start            # Start production server

# Full stack with Docker
docker compose up --build   # Frontend :3000 + Backend :8000
```

---

## Tech Stack

- **Framework**: Next.js 16 (Turbopack), React 19
- **Styling**: Tailwind CSS 4, Framer Motion
- **Chat**: @assistant-ui/react, @assistant-ui/react-data-stream, @assistant-ui/react-markdown, remark-gfm
- **Visualization**: D3.js 7 (treemap, sunburst)
- **AI**: Claude (Haiku + Sonnet) via AWS Bedrock (`@anthropic-ai/bedrock-sdk`)
- **Backend**: Python/FastAPI, Ghost Postgres
- **Language**: TypeScript 6
- **Deployment**: Docker (multi-stage), AWS ECS Fargate

---

## Critical Rules

1. **All LLM access goes through `src/lib/claude.ts`** -- never call Claude directly from routes or components
2. **Skeletons are instant** -- never send a request to the LLM if a skeleton match exists
3. **Dark theme**: bg `#0a0a0a`, text `#fafafa`, accent `#6366f1` -- all generated tools must follow
4. **Tools are sandboxed iframes** -- they communicate via `postMessage` only
5. **Context flows through `window.__ZERO_CONTEXT__`** (tool receives) and `postMessage({type:'context'})` (tool sends)
6. **No API keys in generated tools** -- tools must be self-contained, no external auth
7. **Minimal data exposure** -- context engineering principle: each layer only sees what it needs
8. **Mocho state changes require user review** -- no silent drift, no autonomous updates
9. **All backend calls go through `src/lib/backend.ts`** -- `backendFetch()` adds auth headers
10. **SSE-to-DataStream transform** -- chat streaming converts FastAPI SSE to Vercel AI SDK format via `createSSEToDataStreamTransform()`

---

## Design System

- **Glass effects**: 3-layer (`backdrop-filter: blur(20px)`, inset rim lights via `box-shadow`, top edge highlight via `::before` pseudo-element)
- **Dock**: 56px item base, `scale(1.08)` hover, monochrome default (`bg-white/[0.06] text-white/40`), indigo active (`bg-indigo-500/15 text-indigo-400`)
- **Background**: CSS dot-grid (`opacity 0.03`) + indigo radial glow (`opacity 0.08`), class `.cockpit-bg`
- **Type scale**: H1 `text-2xl font-semibold`, H2 `text-lg`, Body `text-sm`, Meta `text-xs`
- **Responsive layout**: 2-column `lg:grid-cols-[3fr_2fr]` on >1024px, single column below
- **Animations**: Staggered entrance with 200ms total duration (delays: 0/50/100/150ms), `framer-motion`
- **Category colors**: Defined in `CATEGORY_COLORS` map in EncliviaCockpit.tsx (amber for goals/priorities, indigo for projects, red for constraints, etc.)

---

## Business Context

**First customer**: Enclivia / VestQore AG (Philipp). Personal context management system.
**Engagement model**: Milestone-based packages.
**OS-OS vision**: Zero is the canvas layer of the OS-OS factory. Each domain OS gets a customized version.

---

## Current State

**Latest phase**: M3.P10 -- Session commit flow.
- CommitButton calls `POST /api/mojo/sessions/{id}/commit`
- Shows inline result summary (memories extracted, recommendations generated) for 4 seconds
- Refreshes cockpit data and navigates back

### Frontend Build (v2 Overhaul -- Completed)

- EncliviaDock: 7-item glass dock with monochrome luminance, indigo active, pending badge
- EncliviaCockpit: Glass greeting card, responsive 2-column layout, all views (Home, Vault, Mocho, Context, Review, History)
- SessionView: @assistant-ui/react chat with thread list, context sidebar, audit panel, commit flow
- Context visualization: D3 treemap (drill-down) + sunburst (toggle), live-updating on 10s interval
- SSE-to-DataStream streaming proxy for chat
- Inline StateChangeCards in chat messages
- Staggered entrance animations, `pulse-glow` removed, dot-grid + indigo glow background

### Known Issues

- **Phase 2**: No context injection -- sessions don't read from Vault/Mocho when generating LLM responses
- **Phase 2**: No proposed changes from sessions -- LLM doesn't output state change proposals
- **Phase 2**: No context audit trail -- can't see which context items informed a recommendation
- **Ongoing**: Auto-layout overwrites manual positions when spawning new tools
