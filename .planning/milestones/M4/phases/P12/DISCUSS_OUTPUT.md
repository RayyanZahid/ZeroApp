# Phase Discussion: M4.P12 — Treemap (Primary Visualization)

## Phase Goal
Build `ContextTreemap.tsx` — a React component that renders an interactive D3 treemap visualization of the user's Enclivia context (Mocho state entries + Vault items). Area encodes importance weight x count per category. Users can click a category cell to drill into individual items, navigate via breadcrumbs (Root > Category > Item), see hover tooltips with item details, and watch smooth transitions when data updates.

This is the **first visual component** in the M4 visualization pipeline. It consumes the data transforms and color utilities from `viz-utils.ts` (M4.P11) and renders them as an interactive treemap.

## Scope Boundary
- **In scope:**
  - `src/components/ContextTreemap.tsx` — React component with D3 treemap rendering via refs
  - D3 treemap layout using `d3.treemap()` on the hierarchy from `mojoToTreemap()`
  - Area encoding: each cell's area = importance weight (from viz-utils) per item, summed per category
  - Drill-down: click a category cell to zoom into its children (individual items)
  - Breadcrumb navigation: Root > Category > Item, clickable to navigate back up
  - Hover tooltips showing item details (title, category, layer, importance/confidence)
  - Smooth rect transitions (D3 transitions) when data changes or drill state changes
  - 2-tone color scale usage (indigo for Mocho, warm amber for Vault) from viz-utils exports
  - Luminance/opacity mapping from viz-utils for importance/confidence visual encoding
  - `"use client"` directive (D3 DOM manipulation requires client-side rendering)

- **Out of scope:**
  - `ContextSunburst.tsx` (M4.P13)
  - `ContextVizToggle.tsx` (M4.P14)
  - Integration into the cockpit Context dock view (later phase)
  - Polling `/api/mojo` — the component receives data as props; polling is a cockpit concern
  - Production build / Docker validation (later M4 phases)
  - Modifying `viz-utils.ts` — it's complete and ready to consume

## Key Decisions
| Decision | Options Considered | Resolution | Rationale |
|----------|-------------------|------------|-----------|
| Rendering approach | SVG via D3 direct DOM manipulation with React ref; Canvas; React-managed SVG with D3 math only | D3 direct DOM manipulation via React ref (`useRef` + `useEffect`) | Requirement explicitly says "D3 treemap using React refs." D3 transitions need direct DOM control. |
| Component data input | Fetch data internally vs receive as props | Receive `MojoState` (or pre-computed hierarchy) as props | Separation of concerns — polling/fetching is a cockpit integration concern, not a viz concern |
| Drill-down state management | React state (`useState`) vs D3 internal zoom | React `useState` tracking current root node | Breadcrumb navigation requires React to know the current drill path for rendering breadcrumbs |
| Breadcrumb rendering | D3-rendered breadcrumbs vs React-rendered breadcrumbs | React-rendered breadcrumbs outside the SVG | Breadcrumbs are UI navigation, not data visualization — React is more natural |
| Tooltip implementation | D3 tooltip (absolute-positioned div) vs title element vs React portal | D3 tooltip as absolute-positioned div managed in useEffect | Standard D3 pattern; works well with hover events on rects; avoids React re-render overhead |
| Transition approach | D3 `transition()` on enter/update/exit vs CSS transitions vs React animation lib | D3 `transition()` on rect positions/sizes | Requirement says "smooth rect transitions on data updates" — D3 transitions are the canonical approach when D3 owns the DOM |
| Container sizing | Fixed dimensions vs responsive (ResizeObserver) | Responsive with ResizeObserver or parent-driven dimensions | Treemap should fill its container in the cockpit dock view |

## Unknowns Resolved
| Unknown | Resolution | Confidence |
|---------|------------|------------|
| What hierarchy structure does `mojoToTreemap()` return? | 2-level: Root ("Context") > Category groups > Individual items. Each leaf has a numeric `value` derived from importance/confidence weights. Confirmed by reading viz-utils.ts. | High |
| What color/opacity utilities are available? | `getNodeColor(layer)`, `getNodeOpacity(level)`, `getNodeLuminance(level)`, plus constants `MOCHO_BASE` and `VAULT_BASE` — all exported from viz-utils.ts | High |
| What does "importance weight x count per category" mean for area? | The `mojoToTreemap()` already computes `value` per leaf (importanceWeight for vault, confidenceWeight for state). D3's `.sum()` aggregates these up. Category area = sum of child values = effectively weight x count. No extra computation needed. | High |
| What does the TreemapNode interface look like? | `{ name, category, layer, importance, confidence?, value?, children? }` — fully defined in viz-utils.ts | High |
| Where will this component be mounted? | Eventually in the cockpit Context dock view (later integration phase). For now, it just needs to be a standalone, importable React component. | Medium |
| What item details should tooltips show? | TreemapNode has: name, category, layer, importance, confidence. All of these are reasonable tooltip fields. Exact formatting is an implementation detail. | Medium |

## Dependency Status
| Dependency | Type | Status | Notes |
|------------|------|--------|-------|
| M4.P11 (D3 Setup + Data Transforms) | BLOCKED_BY_PHASE | **Completed** | D3 v7 installed, `src/lib/viz-utils.ts` fully built with `mojoToTreemap()`, `mojoToSunburst()`, color scale, opacity/luminance mappers. All artifacts confirmed present. |
| `src/lib/mojo.ts` (MojoState types) | REQUIRES_ARTIFACT | **Available** | VaultItem, StateEntry, StateChange, Recommendation, MojoState interfaces all defined and stable. |
| `src/lib/viz-utils.ts` (TreemapNode type + mojoToTreemap) | REQUIRES_ARTIFACT | **Available** | Exports: `TreemapNode`, `mojoToTreemap()`, `getNodeColor()`, `getNodeOpacity()`, `getNodeLuminance()`, `MOCHO_BASE`, `VAULT_BASE` |

## Risks
| Risk | Likelihood | Impact | Mitigation |
|------|------------|--------|------------|
| D3 DOM manipulation conflicts with React's virtual DOM | Medium | High | Use a dedicated `useRef` container; D3 owns everything inside the ref; React never touches inner SVG elements. Clean up in useEffect return. Standard pattern. |
| SSR/hydration errors from D3 accessing `document`/`window` | Medium | Medium | Component must be `"use client"`. Guard D3 rendering inside `useEffect` (runs only client-side). Don't import D3 at module top level if it has side effects — but d3-hierarchy/d3-treemap are pure. |
| Transitions look janky when drilling down/up | Medium | Medium | Use D3's `transition().duration()` with easing. Key rects by node id/name for smooth enter/update/exit. Test with real data shapes. |
| Empty state (no MojoState data) causes crash | Low | Medium | Guard against empty/null hierarchy. Show a placeholder message when there are no items. |
| Responsive sizing issues in cockpit dock | Low | Medium | Use ResizeObserver or accept width/height as props. Don't hardcode dimensions. |
| Performance with large datasets | Low | Low | Enclivia context is bounded (personal data, not big data). Treemap handles hundreds of nodes easily. |

## Context Summary for Planning

**M4.P11 is fully complete** — D3 v7 is installed, and `src/lib/viz-utils.ts` provides everything this phase needs: the `mojoToTreemap()` function returns a ready-to-use `HierarchyNode<TreemapNode>` with a 2-level structure (root > categories > items), the 2-tone color scale (indigo/amber), and opacity/luminance mapping functions. The `TreemapNode` interface carries `name`, `category`, `layer`, `importance`, `confidence`, and `value` fields — sufficient for rendering, coloring, and tooltip content.

The plan agent should structure work as: (1) Create `src/components/ContextTreemap.tsx` as a `"use client"` component accepting `MojoState` as a prop, (2) Set up SVG container via `useRef` with responsive sizing, (3) Implement D3 treemap layout computation (`d3.treemap()`) in a `useEffect`, (4) Render colored rects with the 2-tone palette and luminance/opacity encoding, (5) Add drill-down via React state tracking the current "zoomed" node — clicking a category cell updates state and re-renders the treemap scoped to that category's children, (6) Render React-based breadcrumb navigation above the SVG reflecting the drill path, (7) Add hover tooltip (absolute-positioned div showing item details), (8) Implement D3 transitions for smooth rect position/size changes on data updates and drill-down/up navigation.

Key constraints: D3 owns the SVG internals (via ref), React owns the breadcrumbs and component lifecycle. The component should be self-contained and importable — it does NOT fetch data or poll the API. It receives `MojoState` as a prop and handles visualization + interaction internally. The dark theme (`#0a0a0a` background) must be respected for tooltip and breadcrumb styling.
