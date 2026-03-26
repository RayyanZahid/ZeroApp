# Zero

> "Describe it. Use it." -- Instant tools from plain English.

**The last app you'll ever need.**

Zero is a composable tool system where tools materialize from nothing. Type what you need -- a calculator, a piano, a spreadsheet, a game -- and it appears instantly. Chain tools together. Embed websites. Generate anything you can describe.

Built in 5 hours at a hackathon. Powered by Claude.

**Landing Page:** [https://zeroapp-pink.vercel.app](https://zeroapp-pink.vercel.app)

---

## How It Works

Zero is a blank canvas. Start typing and a command bar appears. Describe what you want in plain English. Zero either:

1. **Instant match** — Recognizes your request locally (no API call) and renders a pre-built skeleton tool in <50ms
2. **AI generation** — Sends your prompt to Claude, which generates a complete, self-contained HTML tool streamed into a sandboxed iframe

Every tool is a single HTML file with inline CSS and JS. No frameworks inside tools. No build step. Just raw web.

### The Two-Tier Architecture

```
User types "calculator"
       │
       ▼
┌─────────────────┐
│  Local Classify  │ ← keyword matching, regex, zero latency
│  (client-side)   │
└────────┬────────┘
         │ match? ──yes──▶ Skeleton HTML (instant)
         │
         no
         │
         ▼
┌─────────────────┐
│  Haiku Classify  │ ← intent classification, param extraction
│  (server-side)   │
└────────┬────────┘
         │ skeleton exists? ──yes──▶ Skeleton HTML (~2s)
         │
         no
         │
         ▼
┌─────────────────┐
│  Sonnet Generate │ ← full HTML generation, streamed
│  (server-side)   │
└────────┬────────┘
         │
         ▼
    Live tool + cached for next time
```

### Chaining

Select a tool and start typing to **augment** it. Zero sends the existing HTML + your request to Claude, which returns a modified version. This is how you compose:

1. Type `drawing` → canvas appears
2. Select it, type `add color picker` → drawing tool now has a color picker
3. Select it, type `add undo/redo` → now it has undo/redo too

Each chain builds on the last. Context (images, text, data) flows between tools automatically via `postMessage`.

### Website Embedding

Type a URL (`github.com`) or say `open https://wikipedia.org` and Zero embeds the site in a tool window — no browser chrome. A server-side proxy strips `X-Frame-Options` headers, injects a Navigation API interceptor to keep browsing inside the proxy, and rewrites links so you can click around without leaving Zero.

---

## Quick Start

### Prerequisites

- **Node.js** 18+
- **Claude CLI** authenticated (`claude login` or `CLAUDE_CODE_OAUTH_TOKEN` env var)
- A Claude Max or Pro subscription (for the Agent SDK)

### Install & Run

```bash
git clone https://github.com/RayyanZahid/ZeroApp.git
cd ZeroApp
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). Start typing.

### Environment

Create `.env.local` if you need to configure anything:

```env
# No API keys needed — uses Claude CLI auth via Agent SDK
# The Agent SDK authenticates through your Claude subscription
```

---

## Project Structure

```
src/
├── app/
│   ├── page.tsx              # Main workspace — reducer, layout, tool lifecycle
│   ├── layout.tsx            # Root layout
│   ├── globals.css           # Theme, animations, scrollbar hiding
│   └── api/
│       ├── classify/route.ts # Haiku intent classification (with cache check)
│       ├── generate/route.ts # Sonnet HTML generation (streamed)
│       ├── augment/route.ts  # Sonnet tool augmentation (streamed)
│       ├── cache/route.ts    # GET/POST/DELETE tool cache management
│       └── proxy/route.ts    # Web proxy — strips headers, intercepts navigation
│
├── components/
│   ├── CommandBar.tsx        # Floating command input, context chips, chain labels
│   ├── ToolWindow.tsx        # Draggable/resizable iframe wrapper, loading states
│   ├── EmptyState.tsx        # Particle field + "zero" branding
│   ├── ConnectionLines.tsx   # Visual lines between chained tools
│   └── Toast.tsx             # Error/status notifications
│
├── engine/
│   ├── local-classify.ts     # Client-side keyword → tool type matching
│   ├── classifier.ts         # Haiku-powered intent classification
│   ├── generator.ts          # Sonnet-powered HTML generation + augmentation
│   ├── skeletons.ts          # Registry of all 63 pre-built skeleton tools
│   └── cache.ts              # File-based tool cache (fuzzy matching)
│
├── skeletons/                # 63 pre-built tool templates
│   ├── calculator.ts
│   ├── piano.ts
│   ├── snake.ts
│   ├── timer.ts
│   ├── ... (63 files)
│   └── world-clock.ts
│
└── lib/
    ├── claude.ts             # Claude Agent SDK wrapper (claude, claudeJSON, claudeStream)
    ├── prompts.ts            # System prompts for classify/generate/augment
    └── sounds.ts             # UI sound effects
```

---

## Features

### 63 Instant Skeleton Tools

These spawn in <50ms with zero API calls:

| Category | Tools |
|----------|-------|
| **Productivity** | Calculator, Notes, Todo, Kanban, Timer, Stopwatch, Countdown, Focus Timer, World Clock |
| **Creative** | Drawing, Whiteboard, Pixel Art, Gradient Maker, Box Shadow, Color Picker, Palette |
| **Games** | Snake, Tetris, 2048, Minesweeper, Tic Tac Toe, Memory Game |
| **Music** | Piano, Drums, Metronome |
| **Dev Tools** | JSON Formatter, Regex Tester, Base64, CSV Viewer, HTML Preview, Diff Viewer, Markdown |
| **Image** | Upload, Resize, Crop, Filter, Text Overlay |
| **Utilities** | QR Code, Password Generator, UUID, Lorem Ipsum, Emoji Picker, Word Counter |
| **Finance** | Tip Calculator, Mortgage, Compound Interest, BMI, Currency Converter |
| **Fun** | Dice, Coin Flip, Random Number, Breathing Exercise, Meditation, Vote/Poll, Scoreboard |
| **Data** | Charts (pie, bar, line, doughnut), Flashcards |

### AI-Generated Tools

Anything not in the skeleton list gets generated live by Claude Sonnet. Ask for:
- "spreadsheet" → full spreadsheet with formulas
- "webcam with filters" → camera feed with real-time effects
- "music visualizer" → audio-reactive graphics
- Whatever you can describe

Generated tools are **cached** — second request is instant.

### Parallel Spawning

The command bar is fire-and-forget. Submit a prompt, it closes immediately, and you can type another while the first is still generating. Spawn 5 tools at once — they all load in parallel.

### Auto-Layout

Tools tile automatically in a responsive grid. Spawn more tools and everything reshuffles. Resize the window and tools reflow. Click **Tidy** in the bottom toolbar to re-layout manually.

### Zoom

`Ctrl + Scroll` (or `Cmd + Scroll`) to zoom the workspace from 20% to 300%. Bottom toolbar shows current zoom level.

### Web Proxy

Type any URL or domain to embed websites. The proxy:
- Fetches pages server-side, stripping `X-Frame-Options` and CSP headers
- Injects `<base href>` for correct relative URL resolution
- Intercepts all navigation (Navigation API, link clicks, form submissions, fetch, XHR, history API) to keep browsing inside the proxy
- Works for content sites (Wikipedia, Hacker News, docs). Won't work for sites requiring auth.

### Caching

Every AI-generated tool is saved to `.tool-cache.json`. Features:
- **Fuzzy matching** — "calc" matches a cached "calculator" (>70% similarity)
- **Persistent** — survives server restarts
- **Manageable** — view, delete individual entries, or clear all from the Cache panel in the bottom toolbar

---

## Keyboard Shortcuts

| Key | Action |
|-----|--------|
| Any letter/number | Open command bar and start typing |
| `Enter` | Submit command |
| `Escape` | Close command bar / deselect tool |
| `Delete` / `Backspace` | Close selected tool |
| `Ctrl + Scroll` | Zoom in/out |

---

## How Tools Work Internally

Each tool is a self-contained HTML document rendered in a sandboxed iframe. Tools communicate with the workspace via `postMessage`:

```javascript
// Tool receives context from parent
window.__ZERO_CONTEXT__  // { imageData, text, url, data, ... }

// Tool sends state back to parent
window.parent.postMessage({ type: 'context', data: { text: 'hello' } }, '*')

// Tool requests self-destruction
window.parent.postMessage({ type: 'dissolve' }, '*')
```

A bootstrap script is injected into every tool iframe that:
- Auto-attaches the tool's ID to all outbound messages
- Forwards keystrokes to the parent (so the command bar works even when an iframe has focus)
- Hides scrollbars for a clean look

---

## For AI Agents

If you're an AI agent working on this codebase:

### Key Patterns

- **State management**: Single `useReducer` in `page.tsx` with typed actions. All tool state lives in `WorkspaceState.tools` (a `Record<string, ToolInstance>`).
- **Async operations**: Tool generation uses fire-and-forget IIFEs inside `handleSubmit`. State is read via `stateRef.current` to avoid stale closures.
- **Tool lifecycle**: `loading` → `streaming` → `active` → `closing`. The `SPAWN_TOOL` action preserves selection if a tool is active (doesn't steal focus during parallel spawns).

### Adding a New Skeleton Tool

1. Create `src/skeletons/my-tool.ts`:
```typescript
export function myToolSkeleton(params: Record<string, unknown>): string {
  return `<!DOCTYPE html>
<html><head>
<style>/* dark theme: bg #0a0a0a, text #fafafa, accent #6366f1 */</style>
</head><body>
<!-- Your tool HTML -->
<script>
// Send state: window.parent.postMessage({type:'context', data:{...}}, '*')
// Dissolve:   window.parent.postMessage({type:'dissolve'}, '*')
</script>
</body></html>`;
}
```

2. Register in `src/engine/skeletons.ts`:
```typescript
import { myToolSkeleton } from "@/skeletons/my-tool";
// Add to registry:
"my-tool": myToolSkeleton,
```

3. Add keyword mapping in `src/engine/local-classify.ts`:
```typescript
"my tool": ["my-tool", "My Tool"],
```

4. Optionally add to the Haiku classifier's tool type list in `src/lib/prompts.ts`.

### Key Files to Understand

- `src/app/page.tsx` — The brain. Reducer, layout computation, tool spawning, chaining, event handling. ~700 lines.
- `src/components/ToolWindow.tsx` — Iframe rendering, drag/resize, loading emoji states, bootstrap injection.
- `src/engine/local-classify.ts` — Fast-path keyword matching. Add entries here for instant tool spawning.
- `src/engine/cache.ts` — File-based cache with fuzzy prompt matching. Simple Map + JSON persistence.
- `src/lib/claude.ts` — Thin wrapper around `@anthropic-ai/claude-agent-sdk`. Three exports: `claude()`, `claudeJSON()`, `claudeStream()`.

### Known Limitations

- `claudeStream()` uses the Agent SDK's `query()` which yields complete messages, not token-by-token. "Streaming" is effectively one big chunk. True streaming would need the raw Anthropic API with SSE.
- The web proxy can't handle sites requiring authentication or complex SPAs with heavy CORS.
- Auto-layout recomputes on tool count change. Manual drag positions are overwritten on next layout trigger.

---

## Tech Stack

| Layer | Tech |
|-------|------|
| Framework | Next.js 16 (Turbopack) |
| UI | React 19, Tailwind CSS 4, Framer Motion |
| AI | Claude Agent SDK (Haiku for classification, Sonnet for generation) |
| Language | TypeScript 6 |
| Tools | Self-contained HTML/CSS/JS in sandboxed iframes |

---

## License

ISC
