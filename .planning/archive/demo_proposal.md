# Enclivia Demo Proposal
## What to build for the first customer showcase

---

## Situation

**Customer**: Enclivia — wants a personal AI workspace with durable context, structured state, and bounded recommendations across sessions (see `enclivia_mvp_spec.md`).

**What we have**: Zero — a beautiful composable tool system with 63 instant tools, AI generation, chaining, and a polished canvas UI. But it's **stateless** and **only works with Claude Agent SDK** (not Bedrock).

**What we need for the demo**: Show the customer that OS-OS can rapidly generate a domain-specific AI OS. We don't need to build all of Enclivia — we need to show the *architecture* working with *their domain concepts* layered on top.

---

## Priority 1: Fix LLM Access (BLOCKING)

### Problem
`src/lib/claude.ts` uses `@anthropic-ai/claude-agent-sdk` which requires Claude Max/Pro OAuth. This won't work for enterprise demos or customer deployments.

### Solution
Replace the LLM backend with AWS Bedrock using `@anthropic-ai/sdk` (already in package.json).

### Scope
**Only one file changes**: `src/lib/claude.ts`

```
Before: import { query } from "@anthropic-ai/claude-agent-sdk"
After:  import AnthropicBedrock from "@anthropic-ai/bedrock-sdk"
```

### Implementation

1. Install `@anthropic-ai/bedrock-sdk`
2. Rewrite `src/lib/claude.ts` to use Bedrock:
   - `claude()` → `client.messages.create()` (non-streaming)
   - `claudeJSON()` → same but parse JSON from response
   - `claudeStream()` → `client.messages.stream()` with proper SSE chunking
3. Add `.env.local` with:
   ```
   AWS_REGION=us-east-1
   AWS_ACCESS_KEY_ID=...
   AWS_SECRET_ACCESS_KEY=...
   # Model IDs
   BEDROCK_HAIKU_MODEL=us.anthropic.claude-haiku-4-5-20251001-v1:0
   BEDROCK_SONNET_MODEL=us.anthropic.claude-sonnet-4-6-20250610-v1:0
   ```
4. Map model names: `"haiku"` → env BEDROCK_HAIKU_MODEL, `"sonnet"` → env BEDROCK_SONNET_MODEL

### Effort: ~1 hour
### Impact: Everything works. True token-by-token streaming. Enterprise-deployable.

---

## Priority 2: Demo-Ready Enclivia Features (2-3 hours)

These are the minimum features to demonstrate the Enclivia thesis on top of Zero's canvas. The goal is to walk through the 5-step demo scenario from the spec (Section 18).

### Feature A: Workspace Home (skeleton tool)

A new skeleton tool `workspace-home` that shows:
- Current priorities (hardcoded for demo, editable)
- Active projects
- Open loops / unresolved items
- Recommended next actions
- "Start Session" button

**Why**: This is Demo Step 1. The customer opens Zero and sees their state at a glance.

**Implementation**: New skeleton in `src/skeletons/workspace-home.ts`. Reads from `localStorage` for persistence across page reloads.

### Feature B: Vault (skeleton tool)

A new skeleton tool `vault` that provides:
- Add/edit/archive durable context items
- Categories: goals, preferences, constraints, projects, decisions, notes
- Items tagged and searchable
- Stored in `localStorage`

**Why**: This is the "Durable Context" layer (Spec Section 8.2). The customer sees their persistent context.

**Implementation**: New skeleton `src/skeletons/vault.ts`. CRUD UI for structured items.

### Feature C: State View (skeleton tool)

A new skeleton tool `state-view` ("Mojo") that shows:
- Goals, priorities, constraints, preferences
- Active projects, standing assumptions
- Unresolved questions, recent changes
- Each item shows source, recency, confidence
- Editable inline

**Why**: This is Demo Step 1 + Step 5 (Spec Section 8.3). The customer inspects what the system "believes".

**Implementation**: New skeleton `src/skeletons/state-view.ts`. Reads/writes `localStorage`.

### Feature D: Session with Recommendations

Modify the generate prompt to be context-aware:
- When a "work session" is started, inject vault items + state into the generation prompt
- After a session, generate 2-5 bounded recommendations with rationale + uncertainty
- Show as a dedicated recommendation card (new skeleton `recommendations.ts`)

**Why**: Demo Steps 2 + 3. The customer asks for help, gets context-aware bounded guidance.

**Implementation**:
- New skeleton `src/skeletons/recommendations.ts`
- Small prompt modification in `src/lib/prompts.ts` to add Enclivia context injection

### Feature E: State Update Review

After a session, show proposed state changes:
- "New priority identified", "Assumption updated", etc.
- Accept / Reject / Edit buttons per change
- Accepted changes update localStorage state

**Why**: Demo Step 4. The customer controls how state evolves.

**Implementation**: New skeleton `src/skeletons/state-review.ts`.

---

## Demo Script (5 minutes)

### Scene 1: "Here's your workspace" (30s)
- Open Zero → auto-spawns Workspace Home
- Shows priorities, active projects, recommended actions
- "This was generated from your specification in under a week using OS-OS"

### Scene 2: "Your context persists" (60s)
- Open Vault → show pre-loaded goals, constraints, projects
- Add a new constraint: "Budget capped at $50K for Q2"
- "Everything you store here persists and informs every future session"

### Scene 3: "Let's work on a decision" (90s)
- Type: "Help me decide between expanding to EU market or doubling down on US"
- AI generates a decision workspace that references vault context
- Shows it knows about existing priorities and constraints
- "Notice it didn't start from zero — it used your stored context"

### Scene 4: "Bounded recommendations" (60s)
- Show 3-4 recommendations with rationale
- Each has uncertainty signals: "Missing: competitor analysis for EU"
- "It tells you what it doesn't know, not just what it thinks"

### Scene 5: "You control the state" (60s)
- State Review card appears with proposed updates:
  - "New priority: EU expansion evaluation"
  - "Updated constraint: Q2 budget $50K"
  - "New open question: Need competitor analysis"
- Accept two, reject one, edit one
- Switch to State View → shows updated state
- "Your workspace evolves deliberately, never silently"

### Close: "This was generated by OS-OS" (30s)
- "What you just saw took us one week to customize for your domain"
- "The same factory generates Legal-OS, Compliance-OS, any vertical"
- "Your domain expertise + our factory = your AI operating system"

---

## What NOT to Build for Demo

- Multi-user / collaboration
- Real database (localStorage is fine for demo)
- Authentication / billing
- Full history/continuity log (just show state changes)
- Third-party integrations
- Autonomous execution

---

## Implementation Order

1. **Fix Bedrock** (`src/lib/claude.ts`) — everything else is blocked
2. **Workspace Home skeleton** — the opening impression
3. **Vault skeleton** — the persistence story
4. **State View skeleton** — the inspectability story
5. **Recommendations skeleton** — the decision support story
6. **State Review skeleton** — the trust/control story
7. **Seed demo data** — pre-populate localStorage with realistic Enclivia persona
8. **Polish & rehearse** — smooth transitions, no loading jank

**Total estimated effort: 4-6 hours**
