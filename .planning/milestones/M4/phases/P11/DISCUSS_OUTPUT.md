# Phase Discussion: M4.P11 — D3 Setup + Data Transforms

## Phase Goal
Install D3 v7 with TypeScript types into the ZeroApp project, and create a new `viz-utils.ts` utility module that transforms `MojoState` data (Vault items + Mocho state entries) into D3-compatible hierarchy structures for treemap and sunburst visualizations. This phase also defines the restricted 2-tone color scale used by all subsequent visualization phases.

This is a **foundational data layer** phase — it produces no UI, but everything in the visualization pipeline (ContextTreemap, ContextSunburst, ContextVizToggle) depends on it.

## Scope Boundary
- **In scope:**
  - `npm install d3 @types/d3` (D3 v7)
  - Create `src/lib/viz-utils.ts` with exported functions:
    - `mojoToTreemap(state: MojoState)` — returns a D3 `HierarchyNode` suitable for `d3.treemap()`
    - `mojoToSunburst(state: MojoState)` — returns a D3 `HierarchyNode` suitable for `d3.partition()` (sunburst)
  - Restricted 2-tone color scale definition (indigo for Layer 1 / Mocho, warm neutral for Layer 2 / Vault)
  - Importance/confidence-to-luminance and opacity mapping logic
  - TypeScript types for the hierarchy node data payloads

- **Out of scope:**
  - React components (ContextTreemap.tsx, ContextSunburst.tsx, ContextVizToggle.tsx — later phases)
  - Actual D3 rendering / DOM manipulation
  - Polling `/api/mojo` — that's a cockpit integration concern
  - Breadcrumb navigation, tooltips, click interactions
  - Production build / Docker concerns (later M4 phases)

## Key Decisions
| Decision | Options Considered | Resolution | Rationale |
|----------|-------------------|------------|-----------|
| Where to place viz-utils.ts | `src/lib/viz-utils.ts` vs `src/utils/viz-utils.ts` | `src/lib/viz-utils.ts` | All existing utility modules live in `src/lib/` (mojo.ts, claude.ts, etc.) — follow convention |
| D3 import strategy | Full `d3` package vs modular (`d3-hierarchy`, `d3-scale`, etc.) | Full `d3` package | Simpler for a project with multiple D3 viz types; tree-shaking in Next.js handles bundle size; `@types/d3` covers everything |
| Warm neutral color for Vault | Amber/tan, warm gray, sand | Recommend warm amber/tan (e.g., `#b45309` / amber-700 range) | Complements indigo well, high contrast on dark `#0a0a0a` background, distinct from the existing accent `#6366f1` |
| Indigo base for Mocho | Tailwind indigo-500 `#6366f1` vs darker indigo | Use `#6366f1` (matches existing accent color) | Consistency with app's accent color; Mocho is the kernel / primary layer |
| Hierarchy structure — treemap | Flat list vs grouped by category | Grouped by category (2-level: root → categories → items) | Treemap requirement says "area encoding = importance weight x count per category" and "drill into individual items within category" — implies category grouping |
| Hierarchy structure — sunburst | 2-ring vs 3-ring | 3-ring: Mocho → Vault → Activity | Later phase (ContextSunburst) specifies 3 rings; data transform must produce 3-level hierarchy |
| Luminance/opacity mapping | Continuous scale vs discrete steps | Discrete 3-step mapping (maps to high/medium/low confidence and critical/high/normal importance) | Source data uses discrete enum values, not continuous numbers |

## Unknowns Resolved
| Unknown | Resolution | Confidence |
|---------|------------|------------|
| What is `MojoState`? | Fully defined in `src/lib/mojo.ts` — `{ vault: VaultItem[], state: StateEntry[], changes: StateChange[], recommendations: Recommendation[], lastSessionAt }` | High |
| What fields drive treemap sizing? | `importance` on VaultItem (critical/high/normal) and count per category. The requirement says "importance weight x count per category." | Medium — "importance weight" needs to be converted to numeric values (e.g., critical=3, high=2, normal=1) |
| What fields drive luminance/opacity? | `importance` on VaultItem and `confidence` on StateEntry | High |
| What is "Activity" in the sunburst 3rd ring? | Likely `StateChange[]` and/or `Recommendation[]` — the active/recent activity data in MojoState | Medium — the sunburst spec says "Mocho/Vault/Activity" but Activity isn't a formal type. Reasonable to map changes + recommendations as activity. |
| Is D3 already installed? | No — not in package.json dependencies | High |
| Does viz-utils.ts already exist? | No — glob confirms it doesn't exist | High |
| What D3 hierarchy format is needed? | `d3.hierarchy()` input: `{ name, children: [...], value? }` nested object. Both treemap and sunburst use this via `d3.hierarchy().sum().sort()` | High |

## Dependency Status
| Dependency | Type | Status | Notes |
|------------|------|--------|-------|
| Previous phase (unspecified) | BLOCKED_BY_PHASE | Unknown | Phase description says "Previous phase" but no specific phase ID. The phase header says "No upstream dependencies — this phase can start independently." We treat this as unblocked. |
| `src/lib/mojo.ts` (MojoState types) | REQUIRES_ARTIFACT | Available | Fully defined with VaultItem, StateEntry, StateChange, Recommendation interfaces |
| `/api/mojo` endpoint | REQUIRES_ARTIFACT | Available (referenced in loadMojo) | Not directly needed for this phase — we only transform the data types, not fetch them |

## Risks
| Risk | Likelihood | Impact | Mitigation |
|------|------------|--------|------------|
| D3 v7 + Next.js 16 SSR conflict (D3 accesses DOM) | Medium | Medium | viz-utils.ts only does data transforms — no DOM access. D3's hierarchy module is pure JS. Rendering components (later phases) will need `"use client"` and refs. |
| "Activity" ring interpretation is wrong | Low | Medium | Define a clear `ActivityNode` type in viz-utils; if the sunburst phase needs adjustment, the transform is isolated and easy to change |
| Bundle size increase from full D3 | Low | Low | D3 v7 is modular even as a full package; Next.js tree-shakes. Could switch to modular imports later if needed. |
| Importance/confidence numeric mapping doesn't match viz expectations | Low | Medium | Define the mapping as configurable constants so downstream phases can adjust |
| Color scale doesn't look good on `#0a0a0a` background | Low | Low | Define colors as exported constants; easy to tune. Use the app's existing indigo `#6366f1` as anchor. |

## Context Summary for Planning

This phase adds D3 v7 as a dependency and creates `src/lib/viz-utils.ts` — a pure data-transform module with no React or DOM dependencies. The key input is the `MojoState` interface already fully defined in `src/lib/mojo.ts`, which contains Vault items (with `category` and `importance`), State entries (with `category` and `confidence`), StateChanges, and Recommendations.

The plan agent should structure work as: (1) install D3 + types, (2) define TypeScript interfaces for hierarchy node data payloads, (3) implement `mojoToTreemap()` producing a 2-level hierarchy (root → category groups → items) with numeric value derived from importance weights, (4) implement `mojoToSunburst()` producing a 3-level hierarchy (Mocho ring → Vault ring → Activity ring), (5) define and export the color scale (indigo base `#6366f1` for Mocho, warm amber/tan for Vault) with luminance/opacity mapping functions that convert discrete confidence/importance enums to visual properties.

Critical constraint: this module must be side-effect-free and SSR-safe (no DOM, no `window`). It's imported by React components in later phases. The color scale and mapping functions should be exported as named constants/functions so downstream visualization components can use them directly. All transforms should return valid input for `d3.hierarchy()` — nested objects with `name`, `children`, and `value` properties.
