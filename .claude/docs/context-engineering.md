# Context Engineering — Technical Design Notes

## What Context Engineering Means for Enclivia

Context engineering is the discipline of deciding **what context flows where, when, and why** across the system's layers. It is NOT "put everything in the prompt." It is the opposite — deliberate, minimal, structured context selection.

---

## The Three Problems

### 1. Context Selection
Not all stored context is relevant to every session. The system must choose what to surface.

**Approaches to explore:**
- Category-based filtering (user requests "help with project X" → pull project X vault items + related constraints)
- Recency weighting (recent state changes are more relevant than stale entries)
- Confidence filtering (high-confidence items included by default, low-confidence items only when explicitly relevant)
- User-directed inclusion ("Consider my budget constraints for this decision")

### 2. Context Boundaries
Each layer exposes only what's needed via explicit API contracts.

```
Mocho (kernel)
  ├── exposes: structured state summary (categories, titles, confidence)
  ├── does NOT expose: raw vault content unless requested
  └── API: getState(), getRelevantContext(topic), proposeUpdate(change)

Vault
  ├── exposes: items by category, filtered by relevance
  ├── does NOT expose: archived items, internal metadata
  └── API: getItems(filter), addItem(), updateItem(), archiveItem()

Session Layer
  ├── receives: selected context from Mocho + Vault
  ├── produces: session output + proposed state changes
  ├── does NOT: directly modify Mocho or Vault
  └── API: startSession(context), getRecommendations(), proposeChanges()

Adjustment Layer
  ├── receives: session output
  ├── transforms: tone, formatting, persona
  ├── does NOT: see or modify kernel/vault state
  └── API: apply(output, glasses)
```

### 3. Context Evolution
How does stored context change over time without bloating or drifting?

**Rules:**
- **Additive by default**: New information creates new entries, doesn't overwrite
- **Explicit replacement**: User must confirm when an entry supersedes another
- **Staleness detection**: Entries not referenced in N sessions get flagged for review
- **Archival, not deletion**: Removed items go to archive, not trash
- **Confidence decay**: Inferred items lose confidence over time if not confirmed

---

## Context Flow for a Typical Session

```
User opens workspace
    │
    ├── Mocho provides: current priorities, recent changes, open questions
    ├── Vault provides: active project items, critical constraints
    └── Result: Home view (what we built)

User starts work session: "Help me decide X"
    │
    ├── System selects relevant context:
    │   ├── Mocho: priorities that relate to X, constraints that apply
    │   ├── Vault: goals, decisions, reference docs tagged to X
    │   └── Filters: skip archived, skip low-relevance, skip unrelated categories
    │
    ├── Context packaged into LLM prompt (structured, not dumped)
    │   ├── "User priorities: [list]"
    │   ├── "Active constraints: [list]"
    │   ├── "Relevant decisions: [list]"
    │   └── "Open questions: [list]"
    │
    └── LLM generates response grounded in selected context

Session produces output
    │
    ├── Recommendations (2-5, bounded, with rationale + uncertainty)
    └── Proposed state changes:
        ├── "New priority identified: ..."
        ├── "Assumption may be outdated: ..."
        └── "New open question: ..."

User reviews proposed changes
    │
    ├── Accept → Mocho updated, logged in history
    ├── Reject → Not applied, logged as rejected
    └── Edit → User modifies before accepting
```

---

## Minimal Data Exposure Principle

Philipp emphasized: **only share what's necessary via APIs**.

This means:
- The LLM prompt should contain a **curated summary**, not the full vault
- Adjustment layers (tone/style) should NOT see vault content
- External integrations (future) should receive only the specific data they need
- The user should be able to see exactly what context was used for any recommendation

**Implementation pattern**: Context is always packaged through an explicit `buildContext(topic, scope)` function that the user can inspect. No implicit context injection.

---

## What We've Built vs. What's Needed

### Built (current prototype)
- Vault with categories and CRUD ✓
- Mocho state with confidence, source, recency ✓
- Recommendations with rationale + uncertainty ✓
- Accept/Reject review flow ✓
- localStorage persistence ✓

### Needed for context engineering proof
- **Context selection logic**: Given a user prompt, select relevant vault/state items
- **Context injection into LLM prompts**: Structured context block in generate/augment calls
- **Proposed changes from sessions**: LLM outputs state change proposals after interaction
- **Context audit trail**: "This recommendation used these 4 context items"
- **Minimal exposure boundaries**: Explicit API contracts between layers
