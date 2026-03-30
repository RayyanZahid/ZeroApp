# Zero v2

> Composable micro-tool system with the Enclivia context management cockpit -- tools from plain English, context-aware AI sessions, and D3-powered visualizations.

Zero is a canvas where tools materialize from natural language. Type what you need and it appears. The Enclivia layer adds a full context management cockpit: a glass-styled dock, persistent Vault/Mocho state backed by Postgres, streaming chat sessions via `@assistant-ui/react`, inline state-change review, and D3 treemap/sunburst context visualizations.

---

## Getting Started

### Prerequisites

- **Node.js** 22+ (Alpine-based Docker image uses 22)
- **Python 3.11+** (for the FastAPI backend)
- **Docker & Docker Compose** (recommended for full-stack)
- **AWS credentials** for Claude via Bedrock
- **Ghost Postgres** database URL (for backend persistence)

### Environment Setup

Copy `.env.example` to `.env.local` and fill in your values:

```bash
cp .env.example .env.local
```

Required variables:

| Variable | Purpose |
|----------|---------|
| `AWS_ACCESS_KEY_ID` | AWS Bedrock auth (Claude LLM) |
| `AWS_SECRET_ACCESS_KEY` | AWS Bedrock auth |
| `AWS_REGION` | AWS region (default: `us-east-1`) |
| `GHOST_DATABASE_URL` | Postgres connection string (backend) |
| `ENCLIVIA_API_KEY` | Shared secret between Next.js proxy and FastAPI |
| `ENCLIVIA_BACKEND_URL` | FastAPI backend URL (default: `http://localhost:8000`) |
| `OPENAI_API_KEY` | Optional -- for OpenViking embeddings |

### Run with Docker Compose (recommended)

```bash
docker compose up --build
```

This starts both the Next.js frontend (port 3000) and the FastAPI backend (port 8000).

### Run locally (development)

```bash
# Terminal 1: Frontend
npm install
npm run dev

# Terminal 2: Backend
cd backend
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

Open [http://localhost:3000](http://localhost:3000).

---

## Usage

### Zero Tool System

Start typing anywhere on the canvas. A command bar appears. Describe what you need:

- **Instant tools** (63 skeletons, <50ms): `calculator`, `piano`, `snake`, `todo`, `timer`
- **AI-generated tools** (Claude Sonnet, streamed): `spreadsheet with formulas`, `webcam with filters`
- **Website embedding**: type any URL (`github.com`) to embed it
- **Chaining**: select a tool, then type to augment it (`add color picker`, `add undo/redo`)

### Enclivia Cockpit

When no tools are open, the Enclivia cockpit appears with a glass-styled dock at the bottom. Seven dock items:

| Item | What it does |
|------|-------------|
| **Home** | Dashboard with priorities, projects, open questions, recommendations |
| **Vault** | Durable context store -- goals, constraints, decisions, references (CRUD with category filters) |
| **Mocho** | Structured kernel state grouped by category with confidence indicators |
| **Context** | D3 treemap (primary) or sunburst (secondary) visualization of all context data |
| **Review** | Accept/reject proposed state changes and recommendations |
| **History** | Browse committed work sessions |
| **Session** | Start a chat session using `@assistant-ui/react` with streaming via SSE-to-DataStream proxy |

### Chat Sessions

The Session view provides a full threaded chat interface. Messages stream from the FastAPI backend through a Next.js proxy (`/api/chat/stream`) that converts SSE to the Vercel AI SDK DataStream protocol. Sessions can propose state changes displayed as inline cards. Commit a session to extract memories and generate recommendations.

### Keyboard Shortcuts

| Key | Action |
|-----|--------|
| Any letter/number | Open command bar |
| `Enter` | Submit command |
| `Escape` | Close command bar / deselect |
| `Delete` / `Backspace` | Close selected tool |
| `Ctrl + Scroll` | Zoom workspace (20%--300%) |

---

## Project Structure

```
src/
  app/
    page.tsx                    # Main workspace: reducer, layout, tool lifecycle
    layout.tsx                  # Root layout
    globals.css                 # Theme (dark), dock glass, cockpit background
    api/
      classify/route.ts         # Haiku intent classification
      generate/route.ts         # Sonnet HTML generation (streamed)
      augment/route.ts          # Sonnet tool augmentation (streamed)
      cache/route.ts            # Tool cache CRUD
      proxy/route.ts            # Web proxy (strips X-Frame-Options)
      chat/stream/route.ts      # SSE-to-DataStream streaming proxy for sessions
      mojo/                     # Proxy routes to FastAPI backend
        route.ts                # GET/POST Mocho state
        changes/route.ts        # State changes
        changes/[id]/route.ts   # Individual change review
        reset/route.ts          # Reset state
        state/staleness/route.ts # Staleness report

  components/
    EncliviaDock.tsx             # 7-item glass dock (56px items, monochrome + indigo active)
    EncliviaCockpit.tsx          # Main cockpit: Home, Vault, Mocho, Context, Review, History views
    SessionView.tsx              # Chat session with commit flow
    ContextTreemap.tsx           # D3 treemap visualization (drill-down, tooltips)
    ContextSunburst.tsx          # D3 sunburst visualization
    ContextVizToggle.tsx         # Treemap/Sunburst toggle
    ContextSidebar.tsx           # Context sidebar panel
    ContextAuditPanel.tsx        # Audit trail panel
    chat/
      Thread.tsx                 # Chat thread UI
      ThreadListSidebar.tsx      # Session list sidebar
      EncliviaRuntimeProvider.tsx # @assistant-ui/react runtime wrapper
      StateChangeCard.tsx        # Inline state change card
      StateChangeCards.tsx       # State change card list
      MarkdownText.tsx           # Markdown renderer (remark-gfm)
    CommandBar.tsx               # Floating command input
    ToolWindow.tsx               # Draggable/resizable iframe wrapper
    EmptyState.tsx               # Particle field background
    ConnectionLines.tsx          # Visual lines between chained tools
    Toast.tsx                    # Notifications

  lib/
    claude.ts                    # LLM client (AWS Bedrock) -- claude(), claudeJSON(), claudeStream()
    mojo.ts                      # Mocho/Vault state management (API calls to backend)
    backend.ts                   # backendFetch() helper for FastAPI proxy calls
    stream-utils.ts              # SSE-to-DataStream transform (FastAPI SSE -> Vercel AI SDK)
    viz-utils.ts                 # D3 data transforms (mojoToTreemap, color/opacity helpers)
    prompts.ts                   # System prompts for classify/generate/augment
    sounds.ts                    # UI sound effects
    env.ts                       # Environment variable helpers

  engine/
    local-classify.ts            # Client-side keyword matching (zero latency)
    classifier.ts                # Haiku-powered intent classification
    generator.ts                 # Sonnet HTML generation + augmentation
    skeletons.ts                 # Registry of 63 pre-built skeleton tools
    cache.ts                     # File-based tool cache with fuzzy matching

  skeletons/                     # 63 individual skeleton tool templates

backend/                         # Python/FastAPI backend
  schema.sql                     # Ghost Postgres DDL
  app/                           # FastAPI application

deploy/                          # AWS ECS deployment scripts
docker-compose.yml               # Local full-stack (frontend + backend)
docker-compose.prod.yml          # Production compose
Dockerfile                       # Multi-stage Next.js build (node:22-alpine)
```

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Framework | Next.js 16 (Turbopack), standalone output |
| UI | React 19, Tailwind CSS 4, Framer Motion |
| Chat | `@assistant-ui/react` + `@assistant-ui/react-data-stream` + `@assistant-ui/react-markdown` |
| Visualization | D3.js 7 (treemap, sunburst) |
| AI | Claude (Haiku + Sonnet) via AWS Bedrock (`@anthropic-ai/bedrock-sdk`) |
| Backend | Python/FastAPI, Ghost Postgres |
| Language | TypeScript 6 |
| Deployment | Docker, AWS ECS (Fargate) |

---

## Design System

- **Background**: `#0a0a0a` with CSS dot-grid (`opacity 0.03`) and indigo radial glow (`opacity 0.08`)
- **Accent**: `#6366f1` (indigo) for active states
- **Glass effects**: 3-layer -- `blur(20px)` backdrop, inset rim lights, top edge highlight
- **Dock items**: 56px base, `scale(1.08)` hover on hovered item only, monochrome default, indigo active
- **Type scale**: H1 `text-2xl`, H2 `text-lg`, Body `text-sm`, Meta `text-xs`
- **Layout**: Responsive 2-column grid on desktop (>1024px): 60/40 split. Single column below 1024px.
- **Animations**: Staggered entrance (200ms total, 0/50/100/150ms delays)

---

## License

MIT
