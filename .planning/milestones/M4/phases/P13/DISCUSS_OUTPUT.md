# Phase Discussion: M4.P13 — Sunburst + Toggle + Integration

## Phase Goal
Deliver three interrelated capabilities: (1) a `ContextSunburst.tsx` component rendering an interactive, zoomable D3 sunburst chart with 3 concentric rings (Mocho/Vault/Activity), (2) a `ContextVizToggle.tsx` component that lets users switch between the treemap (default, from P12) and sunburst views, and (3) integration of both visualizations into the cockpit's "Context" dock view — replacing the current `ContextPlaceholderView` — with live polling of `/api/mojo` every 10 seconds (or on cockpit focus) and D3 transitions on data changes.

This phase transforms the "Context" dock tab from a placeholder into a fully functional, interactive visualization hub.

## Scope Boundary
- **In scope:**
  - `src/components/ContextSunburst.tsx` — D3 sunburst via `d3.partition()` + `d3.arc()`, using `mojoToSunburst()` from viz-utils
  - 3 rings: Ring 1 = Mocho (state entries), Ring 2 = Vault (items), Ring 3 = Activity (changes + recommendations)
  - Click segment to zoom in (re-root the sunburst), click center to zoom out
  - `src/components/ContextVizToggle.tsx` — UI toggle switching between treemap (default) and sunburst
  - Integration into `EncliviaCockpit.tsx` — replace `ContextPlaceholderView` with the toggle + active visualization
  - Polling `/api/mojo` every 10 seconds (or on cockpit/document focus) to keep viz data fresh
  - D3 transitions (arc tweens) on data change for smooth visual updates
  - 2-tone color scale (indigo for Mocho, warm amber for Vault) — reuse from viz-utils

- **Out of scope:**
  - Modifying `ContextTreemap.tsx` (already complete from P12)
  - Modifying `viz-utils.ts` (already provides `mojoToSunburst()` and color utilities)
  - Production build / Docker validation (later M4 phases)
  - New API routes or backend changes
  - Modifying `EncliviaDock.tsx` (the "context" dock tab already exists)

## Key Decisions
| Decision | Options Considered | Resolution | Rationale |
|----------|-------------------|------------|-----------|
| Sunburst rendering approach | D3 direct DOM via ref (like treemap) vs React-managed SVG with D3 math only | D3 direct DOM via `useRef` + `useEffect` | Consistent with treemap pattern from P12; arc transitions require D3's `attrTween` for path interpolation |
| Sunburst component data input | Internal fetch vs props | Receive `MojoState` as props (same as treemap) | Keep viz components pure — polling responsibility stays at the integration/cockpit level |
| Zoom interaction model | D3's `d3.zoom()` vs custom click-based zoom (re-root) | Custom click-based re-root zoom | Requirements specify "click segment to zoom in, click center to zoom out" — this is the standard sunburst zoom pattern (see d3 sunburst-zoom examples) |
| Toggle component design | Tabs vs segmented control vs icon toggle | Segmented control or icon toggle | Simple binary choice (treemap vs sunburst); should be compact and fit the glass UI aesthetic |
| Toggle state ownership | Toggle owns state vs parent owns state | Parent (ContextView integration) owns state, passes to toggle | Parent needs to know which viz to render |
| Polling location | Inside each viz component vs at the cockpit/integration level | At the cockpit/integration level (ContextView or EncliviaCockpit) | Avoids duplicate polling; both viz types consume the same MojoState |
| Polling trigger | Pure interval vs interval + visibility/focus | Interval (10s) + document `visibilitychange` or cockpit focus detection | Requirements say "every 10 seconds (or on cockpit focus)" — both triggers are needed |
| Where to add polling | New context view component vs existing EncliviaCockpit | Likely a new `ContextView` sub-component within EncliviaCockpit that handles polling + toggle + rendering | Keeps EncliviaCockpit clean; the context view has its own polling lifecycle |

## Unknowns Resolved
| Unknown | Resolution | Confidence |
|---------|------------|------------|
| What does `mojoToSunburst()` return? | 3-level hierarchy: Root ("Enclivia") > Rings (Mocho/Vault/Activity) > Categories > Items. Each leaf has numeric `value`. Confirmed in viz-utils.ts lines 148-241. | High |
| What D3 functions are needed for sunburst? | `d3.partition()` for radial layout, `d3.arc()` for path generation, `d3.interpolate()` for arc tweens. All available in d3 v7 (installed). | High |
| Where does the context view currently render? | `EncliviaCockpit.tsx` line 322: `activeView === "context"` renders `ContextPlaceholderView()` — a simple placeholder. This is what we replace. | High |
| Does EncliviaCockpit already poll? | No. It fetches `loadMojo()` once on mount (line 93-103) with a manual `refetch()` callback. No interval polling exists. | High |
| What color does the Activity ring get? | `getNodeColor("activity")` returns `MOCHO_BASE` (indigo) since the function defaults non-vault to indigo. May want a distinct color for activity — but requirements say "restricted 2-tone" so indigo is correct. Could differentiate via opacity. | Medium |
| Does the cockpit pass `mojo` state to child views? | Currently the child views (Home, Vault, Mojo, Review) are inline in EncliviaCockpit and access `mojo` from parent state. The context view can follow the same pattern. | High |
| How to detect "cockpit focus"? | The dock's `activeView` prop already tracks which view is active. When `activeView` changes to `"context"`, trigger a fetch. Also use `document.visibilitychange` for tab focus. | High |

## Dependency Status
| Dependency | Type | Status | Notes |
|------------|------|--------|-------|
| M4.P12 (ContextTreemap) | BLOCKED_BY_PHASE | **Completed** | `src/components/ContextTreemap.tsx` exists and is fully functional with drill-down, breadcrumbs, tooltips, transitions. STATUS.json confirms completion. |
| `src/lib/viz-utils.ts` | REQUIRES_ARTIFACT | **Available** | Exports `mojoToSunburst()`, `SunburstNode`, `getNodeColor()`, `getNodeOpacity()`, `getNodeLuminance()`, `MOCHO_BASE`, `VAULT_BASE`. Ready to consume. |
| `src/lib/mojo.ts` (loadMojo + types) | REQUIRES_ARTIFACT | **Available** | `loadMojo()` fetches from `/api/mojo` and returns `MojoState`. All types defined. |
| `src/components/EncliviaCockpit.tsx` | REQUIRES_ARTIFACT | **Available** | Contains `ContextPlaceholderView` to replace. Already manages `mojo` state and passes it to child views. |
| `src/components/ContextTreemap.tsx` | REQUIRES_ARTIFACT | **Available** | Accepts `{ state: MojoState; className?: string }` as props. Will be one of the two switchable views. |
| D3 v7 | REQUIRES_ARTIFACT | **Available** | Installed (`"d3": "^7.9.0"` in package.json). Includes partition, arc, interpolate — all needed for sunburst. |

## Risks
| Risk | Likelihood | Impact | Mitigation |
|------|------------|--------|------------|
| Arc transition tweening is complex — D3 sunburst zoom transitions require custom `attrTween` with arc interpolation | Medium | Medium | Follow the canonical D3 zoomable sunburst pattern (d3-hierarchy partition + arcTween). Well-documented pattern. |
| Polling every 10s causes unnecessary re-renders when data hasn't changed | Medium | Low | Compare incoming MojoState with current state (shallow key check or JSON hash) before triggering setState. Only update if data actually changed. |
| D3 sunburst path elements conflict with React reconciliation | Low | High | Same mitigation as treemap — D3 owns the SVG internals via ref, React never touches them. Proven pattern from P12. |
| Activity ring empty most of the time (no changes/recommendations) | Medium | Low | Handle gracefully — sunburst should render just 1 or 2 rings when activity is empty. The `mojoToSunburst()` already conditionally includes the activity ring only when data exists. |
| Toggle state not persisted across view switches | Low | Low | Store toggle preference in React state at the cockpit level; could also use localStorage if desired. |
| Polling continues when context view is not active | Low | Low | Only poll when `activeView === "context"` — start interval on mount/activation, clear on deactivation. |

## Context Summary for Planning

**All dependencies are satisfied.** M4.P12 is complete — `ContextTreemap.tsx` is a working component accepting `MojoState` as props. `viz-utils.ts` provides `mojoToSunburst()` returning a ready-to-use D3 hierarchy with 3 rings (Mocho/Vault/Activity), plus all color and opacity utilities. D3 v7 is installed with `partition`, `arc`, and `interpolate` available. The cockpit already has a "context" dock tab that renders a placeholder view (`ContextPlaceholderView` at line 734 of EncliviaCockpit.tsx), and `mojo` state is already loaded and available in the cockpit's React state.

**The phase has three distinct deliverables that should be built in order:** (1) `ContextSunburst.tsx` — a standalone D3 sunburst component following the same pattern as the treemap (props-driven, `useRef` + `useEffect` for D3 DOM, responsive sizing, tooltips). The key technical challenge is the zoom interaction: clicking a segment re-roots the sunburst to that node (standard partition zoom pattern using `d3.partition()` + `d3.arc()` + arc interpolation tweens), and clicking the center navigates back up. (2) `ContextVizToggle.tsx` — a simple UI toggle that emits the selected mode ("treemap" | "sunburst"). (3) Integration into the cockpit's context view — replace `ContextPlaceholderView` with a new component that renders the toggle + the active visualization, adds 10-second interval polling of `/api/mojo` (plus fetch-on-focus when the context view becomes active), and passes the fresh `MojoState` to whichever viz is active.

**Key constraints:** The sunburst must use the same 2-tone color palette (indigo/amber) and dark theme as the treemap. Polling should be scoped to when the context view is active to avoid unnecessary network traffic. The existing `EncliviaCockpit` already calls `loadMojo()` once on mount — the new polling logic should either augment this or be self-contained within the context view sub-component. Both viz components should handle empty data gracefully (the sunburst may have 0-3 rings depending on available data).
