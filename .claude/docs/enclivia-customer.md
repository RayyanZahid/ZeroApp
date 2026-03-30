# Enclivia — Customer & Product Understanding

## The Customer

**Philipp** — founder of **VestQore AG** (Switzerland). Product thinker, not a builder. Has deep domain insight from health tech and F1 strategy work. Wants a scoped paid mandate with milestone-based packages, not a co-founder arrangement.

**Working mode**: Fixed scope, fixed output, fixed fee per package. Each package confirmed in writing before work starts. Go/no-go decision between packages.

---

## The Core Idea

Enclivia is **not** a chatbot with memory. It is a **personal context management system** — a user-owned environment where durable context accumulates, matures, and endures across changing models, tools, and sessions.

**The problem**: Every time you use AI, you start from zero. Your priorities, constraints, decisions, working logic — gone. You rebuild it every session. Current solutions offer recall, but remain fragmented, vendor-bound, or too shallow.

**The thesis**: The next meaningful step in AI comes not from models alone, but from environments that can **preserve, structure, and evolve** user-relevant context in a deliberate and reliable way.

**Key distinction**: Not "better memory" — a coherent system for **continuity, state, and recommendation**.

---

## Architecture: 4 Layers

Philipp described a 4-layer architecture:

```
Layer 4: Adjustment Layers ("glasses")
         Communication tone, formatting, persona overlays
         Sits on top — does NOT affect the core memory
         ↓
Layer 3: Workflow / Session Layer
         Active work sessions, decision support, tool coordination
         Reads from kernel, proposes updates back
         ↓
Layer 2: Vault (Durable Context Store)
         Goals, constraints, preferences, projects, decisions, notes, references
         User creates, edits, archives. Nothing accumulates silently.
         ↓
Layer 1: Mocho (The Kernel)
         Named after Austin Powers — the durable personal core
         Structured state that carries continuity across time
         Priorities, assumptions, open questions, confidence levels
         Inspectable, editable, transparent about sources
```

### Critical Design Principles

1. **Minimal data exposure** — API communication only shares what's necessary. Never over-share personal/private data.
2. **Memory over time** — Track development and maintain context across interactions, not just point-in-time snapshots.
3. **Deliberate evolution** — State changes are proposed, reviewed, accepted/rejected. No silent drift.
4. **User-owned** — Context belongs to the user, not the vendor. Portable across models and tools.
5. **Adjustment layers are separate** — Tone, style, persona are "glasses" on top of the kernel. They don't contaminate core memory.

---

## Context Engineering Focus

This is the central technical challenge Philipp cares about most:

### What flows where
- **Mocho → Vault**: Kernel reads durable items to inform structured state
- **Vault → Session**: Sessions receive relevant context (not all context)
- **Session → Mocho**: Sessions propose state updates (reviewed before accepted)
- **API boundaries**: Each layer exposes only what's needed. Explicit contracts.

### Key questions to solve
- How does context get selected for a session? (Not everything is relevant)
- How does the system decide what's durable vs. transient?
- How do you prevent context bloat over time?
- How do you handle conflicting or outdated context?
- What's the minimum data the recommendation layer needs to be useful?

### What Philipp explicitly does NOT want
- Dumping everything into a prompt
- Opaque RAG over chat history
- Autonomous agents making state changes
- Vendor lock-in to any specific model

---

## Package Roadmap (from Working Paper)

| Pkg | Focus | Goal | Key Output |
|-----|-------|------|-----------|
| 1 | Foundation & architecture alignment | Translate thesis → technical working surface | Architecture note, module boundaries, proving surface recommendation, open risks |
| 2 | Core loop & runtime logic | Define one end-to-end system loop | Workflow definition, context/state update logic, orchestration boundaries, recommendation states |
| 3 | Prototype specification | Turn loop into buildable spec | Functional spec, runtime behavior, persistence assumptions, prototype vs MVP scope |
| 4 | Bounded functional prototype | Implement thin but real prototype | Working prototype, walkthrough, documented assumptions, next-package recommendation |

**Where we are**: Our demo effectively shows Package 1 deliverables (architecture working, proving surface identified) plus a preview of Package 4 (working prototype). Packages 2-3 (context engineering specifics) are the critical gap.

---

## Data & Privacy Context

- Philipp's data currently lives on cloud services (Dropbox, Google)
- Separation between personal and professional files exists but is informal
- Mutual NDA agreed to protect exchanged IP
- Any prototype must respect minimal data exposure principle

---

## Origin Stories (Inform the Design)

### Health tech (original Enclivia/Inclivia)
Isolated readouts and fragmented interactions are far less valuable than a system that preserves relevance across time. → Validates **continuity thesis**.

### F1 strategy tool
Rich data + heuristic models work until an unpredictable discontinuity breaks them. In those moments, the challenge is **bounded recommendation, not prediction**. → Validates **recommendation under uncertainty**.

### Both domains showed the same pattern
The need to make decisions with **essential information** rather than drowning in exhaustive data. → Validates **minimal data exposure** principle.
