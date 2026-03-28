# Enclivia MVP Specification
## Product Requirements Design
**Version:** v0.1  
**Purpose:** customer-facing requirements draft for discussion

---

## 1. Product Summary

**Enclivia** is a personal AI workspace that preserves relevant user context over time, maintains a structured state, and supports repeated decision workflows with transparent, bounded recommendations.

This MVP is **not** a full personal operating system.  
It is a focused first product that proves one core loop:

1. user provides durable context and works through recurring tasks  
2. the product updates structured state in a deliberate way  
3. future sessions are improved by that continuity  
4. the product recommends a small set of next actions with rationale

---

## 2. MVP Objective

The MVP must demonstrate that Enclivia can:

- carry forward relevant context across sessions
- maintain a structured and inspectable user state
- support one repeated workflow end to end
- generate bounded recommendations under uncertainty
- let the user review and control important state updates

**Success criterion:** the user feels that the system meaningfully reduces re-explaining, improves continuity, and produces more useful next-step guidance than a standard stateless chat workflow.

---

## 3. Target User for MVP

### Primary user
A knowledge worker, founder, strategist, operator, or researcher with recurring decisions and ongoing priorities.

### Characteristics
The MVP is designed for users who:
- revisit the same problems over time
- manage multiple ongoing priorities
- need continuity across sessions
- value structure, traceability, and context-aware guidance
- do not want full autonomy from the system

### Explicit non-goals for MVP
The MVP is not designed for:
- sensitive medical decision-making
- safety-critical domains
- fully autonomous agent execution
- broad consumer use cases
- multi-user collaboration as a core requirement

---

## 4. Core Product Thesis to Validate

The MVP validates the following hypothesis:

> A user gains meaningful value when an AI product can preserve durable context, maintain structured state across time, and use that state to support repeated workflows with transparent recommendations.

The MVP must therefore prove **continuity**, **statefulness**, and **bounded guidance**.

---

## 5. MVP Scope

The MVP covers a single bounded workflow category:

### Recommended proving surface
**Personal strategic workspace / recurring decision support**

This may include tasks such as:
- reviewing current priorities
- continuing an active project
- comparing options
- identifying next actions
- surfacing open loops and unresolved questions
- reflecting on changes since the last session

The MVP should remain narrow enough that the user can clearly see:
- what context is being used
- what state exists
- what changed
- why recommendations are being made

---

## 6. User Jobs to Be Done

The MVP should enable the user to:

1. **Store durable context**  
   Save goals, constraints, preferences, projects, notes, and key reference material.

2. **Resume work without starting over**  
   Return to a session and continue from prior context with minimal re-explaining.

3. **See current state clearly**  
   Understand current priorities, active projects, assumptions, and unresolved items.

4. **Update state deliberately**  
   Accept, reject, or edit important changes to durable state.

5. **Get bounded recommendations**  
   Receive a small number of relevant next actions with clear reasoning and uncertainty signals.

6. **Review continuity over time**  
   Inspect decisions, state updates, and prior recommendations.

---

## 7. Product Principles

The MVP must follow these principles:

### 7.1 Durable, not noisy
The product should preserve meaningful context, not accumulate raw clutter.

### 7.2 Structured, not magical
The user must be able to inspect and edit durable state.

### 7.3 Bounded, not overconfident
Recommendations must be limited in scope and explicit about uncertainty.

### 7.4 Assistive, not autonomous
The MVP supports the user’s decisions; it does not take over execution.

### 7.5 Transparent over opaque
Important state updates and recommendation logic must be understandable.

---

## 8. Functional Requirements

## 8.1 Workspace Home

The product must provide a home view that summarizes the current user state.

### Requirements
- Display current priorities
- Display active projects or threads
- Display open loops / unresolved items
- Display recent state changes
- Display recommended next actions
- Allow entry into a new work session

### Outcome
The home view should answer:  
**“Where am I right now, what matters, and what should I consider next?”**

---

## 8.2 Vault for Durable Context

The product must provide a durable context area where users can store important information that should persist across sessions.

### Supported content categories
- goals
- preferences
- constraints
- active projects
- decisions
- notes
- reference documents or trusted materials

### Requirements
- User can create, edit, archive, and delete items
- Durable items are clearly distinguished from transient session content
- Items can be tagged or categorized
- Items can be referenced during later sessions
- User can mark certain items as especially important or trusted

### Outcome
The Vault becomes the source of durable, user-relevant context.

---

## 8.3 Structured User State (“Mojo” in internal concept language)

The MVP must maintain a structured representation of the user’s current durable state.

### Minimum state categories
- goals
- priorities
- constraints
- preferences
- active projects
- standing assumptions
- unresolved questions
- recent changes

### Requirements
- State must be visible to the user in a dedicated view
- Each state item must be editable
- Each state item should show at least one of the following where relevant:
  - source
  - recency
  - confidence / certainty
  - status
- The state view must distinguish between durable items and recent inferred updates

### Outcome
The user understands what the system currently “believes” is relevant and can correct it.

---

## 8.4 Work Session Interface

The MVP must provide a session interface where the user can work with the system on current tasks.

### Requirements
- User can ask for help on an active topic or decision
- The product should use relevant Vault items and current state
- The session should support at least these request types:
  - continue prior work
  - summarize current situation
  - compare options
  - recommend next actions
  - identify what changed
  - surface assumptions or open questions
- The system must not behave as if all stored context is equally relevant
- The system should visibly reference the context categories it is using

### Outcome
The user experiences continuity and relevance rather than a blank-slate chat.

---

## 8.5 State Update Review

The MVP must include a deliberate process for updating durable state.

### Requirements
- After relevant sessions, the system proposes candidate updates to durable state
- Candidate updates are presented as a reviewable change set
- User can accept, reject, or modify each proposed update
- Accepted updates become part of durable state
- Rejected updates do not become durable state
- Important updates must be logged in history

### Examples of candidate updates
- new priority identified
- old assumption no longer valid
- project status changed
- new constraint added
- unresolved question created
- preference inferred from repeated behavior

### Outcome
The product avoids silent drift and maintains user trust.

---

## 8.6 Recommendation Layer

The MVP must generate bounded recommendations using current state and relevant durable context.

### Requirements
- Recommendations must be limited in number
- Recommendations must be framed as options, not commands
- Each recommendation must include rationale
- Each recommendation should indicate uncertainty or missing information where relevant
- Recommendations should be grounded in active goals, constraints, and current priorities
- The user should be able to mark recommendations as useful, irrelevant, accepted, or rejected

### Target output format
A recommendation set should include:
- 2 to 5 recommended next actions
- why each action is relevant
- key tradeoffs or constraints
- what the system is uncertain about

### Outcome
The user receives useful, inspectable decision support rather than vague advice.

---

## 8.7 History and Continuity Log

The MVP must provide a way to review continuity across time.

### Requirements
- Show notable sessions
- Show accepted state updates
- Show major decisions
- Show prior recommendations
- Show what changed between earlier and current state where possible

### Outcome
The product gives the user a visible narrative of continuity across time.

---

## 9. User Flow Requirements

## 9.1 First-Time Setup Flow

### User goal
Create a usable starting context without excessive onboarding burden.

### Requirements
- User can add initial goals, priorities, and constraints
- User can add at least one project or active area
- User can provide notes or source material
- Product creates an initial structured state draft
- User reviews and confirms the initial state

### Success condition
The user finishes setup with a clear starting workspace and inspectable state.

---

## 9.2 Returning User Flow

### User goal
Resume work without re-explaining context.

### Requirements
- Home screen summarizes current state
- User can see recent changes since prior session
- User can continue an active project or ask a fresh question
- Product uses prior durable context automatically where relevant

### Success condition
The user feels immediate continuity on return.

---

## 9.3 Decision Support Flow

### User goal
Get help on a recurring decision or prioritization question.

### Requirements
- User submits a question or prompt
- Product retrieves relevant current state
- Product returns bounded recommendations
- Product explains rationale and uncertainty
- User can accept, reject, or discuss the recommendation set

### Success condition
The user receives relevant next-step guidance that reflects prior context.

---

## 9.4 State Review Flow

### User goal
Keep the system aligned with reality.

### Requirements
- Product surfaces candidate state updates after a meaningful session
- User can review updates individually
- User can edit before accepting
- Durable state changes are reflected in the state view and continuity log

### Success condition
The user feels in control of how durable context evolves.

---

## 10. Required Screens / Product Surfaces

The MVP should include the following product surfaces:

### 10.1 Home
Purpose: current overview  
Must show:
- priorities
- active projects
- open loops
- recent changes
- recommended next actions

### 10.2 Vault
Purpose: durable context management  
Must support:
- adding and editing durable items
- viewing categorized items
- archiving or removing items

### 10.3 State View
Purpose: inspectable structured state  
Must show:
- the current user state
- recency / status / confidence where relevant
- editable state entries

### 10.4 Work Session
Purpose: active interaction and decision support  
Must support:
- contextual chat or guided session
- continuation of prior work
- recommendation generation
- visibility into what categories of context are being used

### 10.5 Review & History
Purpose: trust and continuity  
Must show:
- candidate state changes
- accepted updates
- decision and recommendation history

---

## 11. Content and Data Requirements

The MVP must distinguish between the following content classes:

### 11.1 Durable content
Longer-lived information that should persist:
- goals
- preferences
- constraints
- project definitions
- standing assumptions
- durable decisions

### 11.2 Session content
Interaction-specific material that may or may not become durable:
- current conversation
- temporary working notes
- ad hoc questions
- draft thinking

### 11.3 Proposed durable updates
Candidate changes inferred from interaction:
- priority changes
- revised assumptions
- new questions
- changed project status
- updated constraints

This distinction is a core requirement of the MVP.

---

## 12. Recommendation Requirements

Recommendations are central to the MVP and must be constrained.

### Requirements
- Recommendations must be specific enough to act on
- Recommendations must not imply certainty where uncertainty exists
- Recommendations must make tradeoffs visible
- Recommendations must be based on current known context
- Recommendations must not silently rely on outdated assumptions
- Recommendations must stay within the user’s declared constraints when available

### Example recommendation types
- prioritize one of several active initiatives
- request a missing input before deciding
- revisit a stale assumption
- close an unresolved loop
- defer a task due to current constraints

---

## 13. Inspectability and User Control Requirements

Trust is a product requirement.

### The MVP must allow the user to:
- inspect current durable state
- inspect recent changes
- edit stored context
- accept or reject inferred updates
- review prior recommendations and decisions
- understand at a high level why a recommendation was produced

### The MVP must avoid:
- hidden durable memory changes
- fully opaque recommendation logic
- uncontrolled accumulation of stale context
- over-automation without user approval

---

## 14. Quality Requirements

The MVP should meet the following quality bar:

### 14.1 Relevance
The product should bring forward relevant context, not just more context.

### 14.2 Stability
The structured state should remain coherent across repeated sessions.

### 14.3 Clarity
Users should understand what the product stores and why.

### 14.4 Restraint
The product should recommend a limited number of options.

### 14.5 Continuity
Returning to the system should feel materially better than restarting from zero.

---

## 15. Non-Functional Product Requirements

These are product-level expectations rather than technical implementation details.

### 15.1 Low cognitive overhead
The product should reduce user effort, not add administrative burden.

### 15.2 Calm interaction model
The product should feel deliberate, structured, and non-chaotic.

### 15.3 Safe first scope
The MVP should avoid domains that require high-stakes correctness claims.

### 15.4 Explainable outputs
Core outputs must be legible to a non-technical stakeholder.

---

## 16. Out of Scope for MVP

The following should be treated as later-stage capabilities unless directly needed for the proof point:

- autonomous task execution
- broad third-party integrations as a core requirement
- multi-agent system complexity exposed to the user
- deep collaboration and team workspaces
- open-ended life management across all domains
- high-stakes medical or legal support
- predictive systems that imply strong certainty under severe uncertainty
- fully automatic memory updates without review

---

## 17. Acceptance Criteria

The MVP should be considered successful if a target user can:

1. create a durable context baseline  
2. return later and immediately see meaningful continuity  
3. work through a repeated decision workflow without re-explaining everything  
4. review and control durable state changes  
5. receive a bounded recommendation set that feels grounded in their actual situation  
6. inspect what changed over time

---

## 18. Demo Scenario Requirements

A customer-facing demo should prove the following sequence:

### Demo step 1 — Initial state
Show:
- goals
- constraints
- active projects
- priorities

### Demo step 2 — Work session
Show:
- a live decision-support interaction
- how the product uses prior durable context
- how it avoids starting from zero

### Demo step 3 — Recommendations
Show:
- 2 to 5 next-step recommendations
- rationale
- uncertainty or missing information

### Demo step 4 — State update review
Show:
- proposed updates after the interaction
- accept / reject / edit controls

### Demo step 5 — Continuity
Show:
- updated state
- continuity log
- what changed since before the session

This demo flow should make the product thesis tangible.

---

## 19. One-Sentence MVP Definition

**Enclivia MVP is a personal AI workspace that stores durable context, maintains an inspectable structured user state, and supports repeated decision workflows with transparent, bounded recommendations across time.**

---

## 20. Open Product Questions for Next Iteration

The following questions remain intentionally open after MVP definition:

- Which exact proving surface creates the clearest customer value first?
- What is the minimum durable state schema needed to be useful without becoming bloated?
- How much review friction is acceptable in the state update process?
- Which recommendation formats are most trusted by users?
- What should qualify as durable vs transient in the first release?
- Which signals best indicate that continuity is genuinely improving outcomes?

---

## Appendix A — MVP Summary Table

| Area | MVP requirement |
|---|---|
| Core value | Continuity across sessions with inspectable state |
| Primary workflow | Repeated decision support / strategic workspace |
| Durable layer | Vault for goals, constraints, projects, notes, decisions |
| State layer | Structured user state with editable entries |
| Interaction layer | Context-aware work session |
| Recommendation layer | 2–5 bounded next-step recommendations with rationale |
| Trust layer | Reviewable state updates and continuity log |
| User control | Accept, reject, edit durable changes |
| Non-goal | Full autonomous personal AI operating system |

## Appendix B — Customer-Facing Positioning

**What the MVP does:**  
Enclivia helps a user preserve what matters across time, maintain a usable current state, and make better recurring decisions without having to rebuild context every session.

**What the MVP does not try to do yet:**  
It does not attempt to automate everything, replace judgment, or solve every domain at once.
