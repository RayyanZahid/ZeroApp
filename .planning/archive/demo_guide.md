# Enclivia Demo Guide
## 5-minute walkthrough for the customer

**Setup**: Open http://localhost:3000 in a clean browser. If state looks stale, click "reset state" (bottom-right corner) before the call.

---

## Opening (30s)

> "I read your concept note and MVP spec carefully. Rather than showing you slides, I built a working prototype that demonstrates your thesis. Let me walk you through it."

---

## Scene 1 — "Your Mojo exists" (60s)

**You're on the Home tab.** Point out:

- **Greeting + stats** — "8 vault items, 7 state entries" — the system already has a structured picture
- **Priorities** — Green dots = high confidence. These came from your concept note: "build bounded prototype" and "prove continuity thesis"
- **Active Projects** — "Enclivia prototype build" with current status
- **Open Questions** — "Minimum viable state schema", "Review friction tolerance" — directly from your Section 20
- **Recommendations** — 3 bounded next actions, each with:
  - Rationale (why this action)
  - Amber `!` uncertainty signal (what the system doesn't know)

> "This is what you described: the system knows where you are, what matters, and what to consider next. Not a blank chat."

---

## Scene 2 — "Your Vault persists" (60s)

**Click the Vault tab.** Point out:

- 8 items pre-loaded from the concept note — goals, constraints, references, decisions
- **Category badges** — goal (amber), constraint (red), reference (blue), project (indigo), decision (rose)
- **Critical flags** — "Prove the Enclivia thesis", "User-owned durable personal core"
- **Filter pills** — click "constraint" to show just constraints: "Not starting with sensitive domains", "Scoped paid mandate, not co-founder"
- Click "All" to return

> "This is the Vault — durable context that persists across sessions. Goals, constraints, decisions, reference material. The user creates, edits, archives. Nothing accumulates silently."

---

## Scene 3 — "Mojo is inspectable" (60s)

**Click the Mojo tab.** Point out:

- State grouped by category: priority, project, constraint, assumption, open-question
- **Confidence dots**: green = high, amber = medium, red = low
- **"inferred" labels** on assumptions and open questions — the system is transparent about what it concluded vs. what the user stated
- **Timestamps** — "updated just now"
- **Remove buttons** on hover — user controls what stays

> "This is the structured state — what the system currently believes is relevant. Every entry shows its source, confidence, and recency. The user can inspect and correct it. This is your Mojo."

---

## Scene 4 — "Deliberate state updates" (60s)

**Click the Review tab.** Show:

- **3 pending recommendations** with Accept/Reject buttons
- Click **Accept** on "Start with founder strategic workspace" — status changes to ACCEPTED
- Click **Reject** on "Separate prototype scope from MVP scope" — status changes, gets strikethrough
- **History section** appears below showing what was accepted and rejected with timestamps

> "Nothing changes silently. After every session, the system proposes updates. You accept, reject, or edit. This is the trust layer you described in your spec — deliberate state evolution."

---

## Scene 5 — "Tools materialize from nothing" (60s)

**Go back to Home tab.** Click **"Start Work Session"** or just start typing.

Type: **calculator** → instant skeleton appears (<50ms, no AI call)

Close it (press Delete or Escape). Then type something custom:

Type: **help me compare three options for the proving surface** → Sonnet generates a custom comparison tool, streamed in real-time via AWS Bedrock

> "This is the composable tool layer. 63 tools are instant. Anything else — describe it and it appears. All of this runs on Claude via AWS Bedrock. No API keys exposed, enterprise-ready infrastructure."

---

## Close (30s)

> "What you just saw maps directly to your concept note:
>
> - **Vault** — durable personal assets, user-owned
> - **Mojo** — structured state with confidence, source, recency
> - **Bounded recommendations** — small number of actions with rationale and uncertainty
> - **Review** — deliberate state updates, no silent drift
> - **Tools** — composable, instant, AI-generated when needed
>
> This prototype was built in one week using our OS-OS factory — the same architecture that powers our production bioinformatics platform. Your thesis works. The question is no longer 'can this be built' — it's 'how fast do we move.'"

---

## If Asked

**"How long did this take?"**
> "One week. Our factory (OS-OS) generates 60-70% of the scaffolding from the Omics-OS blueprint. A domain expert plus our architecture finishes the rest."

**"What's the tech stack?"**
> "Next.js, React, TypeScript, Claude AI via AWS Bedrock. Tools are sandboxed HTML in iframes. State is currently localStorage — production would use a proper persistence layer."

**"What about persistence / database?"**
> "This prototype uses localStorage to demonstrate the concepts. For MVP, we'd add a proper backend — the Vault and Mojo schema are already structured for it."

**"What about the work session with context?"**
> "The architecture supports it — tools receive context via postMessage, and the Vault/Mojo data can be injected into LLM prompts. That's the next implementation step."

**"What would the paid mandate look like?"**
> "Scoped engagement: take this prototype to a testable MVP. Real persistence, session continuity, context-aware recommendations that read from Vault/Mojo. Clear deliverables, clear timeline."
