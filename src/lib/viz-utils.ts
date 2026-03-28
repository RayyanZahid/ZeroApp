import { hierarchy, type HierarchyNode } from "d3";
import type {
  MojoState,
  VaultItem,
  StateEntry,
  StateChange,
  Recommendation,
} from "./mojo";

// ── Node types for D3 hierarchies ────────────────────

export interface TreemapNode {
  name: string;
  category: string;
  layer: "mocho" | "vault";
  importance: string;
  confidence?: string;
  value?: number;
  children?: TreemapNode[];
}

export interface SunburstNode {
  name: string;
  layer: "mocho" | "vault" | "activity";
  type?: string;
  value?: number;
  children?: SunburstNode[];
}

// ── Color constants (2-tone restricted palette) ──────

export const MOCHO_BASE = "#6366f1"; // indigo — Layer 1
export const VAULT_BASE = "#d97706"; // warm amber — Layer 2

export function getNodeColor(layer: "mocho" | "vault" | "activity"): string {
  return layer === "vault" ? VAULT_BASE : MOCHO_BASE;
}

// ── Importance / confidence → visual mapping ─────────

type Level = "critical" | "high" | "normal" | "medium" | "low";

export function getNodeOpacity(level: Level): number {
  if (level === "critical" || level === "high") return 1.0;
  if (level === "normal" || level === "medium") return 0.7;
  return 0.45;
}

export function getNodeLuminance(level: Level): number {
  if (level === "critical" || level === "high") return 1.0;
  if (level === "normal" || level === "medium") return 0.75;
  return 0.55;
}

// ── Weight helpers ───────────────────────────────────

function confidenceWeight(c: StateEntry["confidence"]): number {
  if (c === "high") return 3;
  if (c === "medium") return 2;
  return 1;
}

function importanceWeight(i: VaultItem["importance"]): number {
  if (i === "critical") return 4;
  if (i === "high") return 3;
  return 1;
}

function relevanceWeight(r: Recommendation["relevance"]): number {
  return r === "high" ? 2 : 1;
}

// ── Category label formatting ────────────────────────

function categoryLabel(cat: string): string {
  return cat
    .split("-")
    .map((w) => w[0].toUpperCase() + w.slice(1))
    .join(" ");
}

// ── Treemap transform ────────────────────────────────

export function mojoToTreemap(state: MojoState): HierarchyNode<TreemapNode> {
  const children: TreemapNode[] = [];

  // Group StateEntry items by category
  const stateGroups = new Map<string, StateEntry[]>();
  for (const entry of state.state) {
    const list = stateGroups.get(entry.category) ?? [];
    list.push(entry);
    stateGroups.set(entry.category, list);
  }
  for (const [cat, entries] of stateGroups) {
    children.push({
      name: categoryLabel(cat),
      category: cat,
      layer: "mocho",
      importance: "normal",
      children: entries.map((e) => ({
        name: e.title,
        category: e.category,
        layer: "mocho" as const,
        importance: "normal",
        confidence: e.confidence,
        value: confidenceWeight(e.confidence),
      })),
    });
  }

  // Group VaultItem items (non-archived) by category
  const vaultGroups = new Map<string, VaultItem[]>();
  for (const item of state.vault) {
    if (item.archived) continue;
    const list = vaultGroups.get(item.category) ?? [];
    list.push(item);
    vaultGroups.set(item.category, list);
  }
  for (const [cat, items] of vaultGroups) {
    children.push({
      name: categoryLabel(cat),
      category: cat,
      layer: "vault",
      importance: "normal",
      children: items.map((v) => ({
        name: v.title,
        category: v.category,
        layer: "vault" as const,
        importance: v.importance,
        value: importanceWeight(v.importance),
      })),
    });
  }

  const root: TreemapNode = {
    name: "Context",
    category: "root",
    layer: "mocho",
    importance: "normal",
    children,
  };

  return hierarchy(root).sum((d) => d.value ?? 0);
}

// ── Sunburst transform ───────────────────────────────

export function mojoToSunburst(state: MojoState): HierarchyNode<SunburstNode> {
  const rings: SunburstNode[] = [];

  // Ring 1 — Mocho (state entries)
  const mochoChildren: SunburstNode[] = [];
  const stateGroups = new Map<string, StateEntry[]>();
  for (const entry of state.state) {
    const list = stateGroups.get(entry.category) ?? [];
    list.push(entry);
    stateGroups.set(entry.category, list);
  }
  for (const [cat, entries] of stateGroups) {
    mochoChildren.push({
      name: categoryLabel(cat),
      layer: "mocho",
      children: entries.map((e) => ({
        name: e.title,
        layer: "mocho" as const,
        value: confidenceWeight(e.confidence),
      })),
    });
  }
  if (mochoChildren.length > 0) {
    rings.push({ name: "Mocho", layer: "mocho", children: mochoChildren });
  }

  // Ring 2 — Vault (non-archived)
  const vaultChildren: SunburstNode[] = [];
  const vaultGroups = new Map<string, VaultItem[]>();
  for (const item of state.vault) {
    if (item.archived) continue;
    const list = vaultGroups.get(item.category) ?? [];
    list.push(item);
    vaultGroups.set(item.category, list);
  }
  for (const [cat, items] of vaultGroups) {
    vaultChildren.push({
      name: categoryLabel(cat),
      layer: "vault",
      children: items.map((v) => ({
        name: v.title,
        layer: "vault" as const,
        value: importanceWeight(v.importance),
      })),
    });
  }
  if (vaultChildren.length > 0) {
    rings.push({ name: "Vault", layer: "vault", children: vaultChildren });
  }

  // Ring 3 — Activity (changes + recommendations)
  const activityChildren: SunburstNode[] = [];

  if (state.changes.length > 0) {
    activityChildren.push({
      name: "Changes",
      layer: "activity",
      children: state.changes.map((c) => ({
        name: c.entryTitle,
        layer: "activity" as const,
        type: c.type,
        value: 1,
      })),
    });
  }

  if (state.recommendations.length > 0) {
    activityChildren.push({
      name: "Recommendations",
      layer: "activity",
      children: state.recommendations.map((r) => ({
        name: r.action,
        layer: "activity" as const,
        value: relevanceWeight(r.relevance),
      })),
    });
  }

  if (activityChildren.length > 0) {
    rings.push({
      name: "Activity",
      layer: "activity",
      children: activityChildren,
    });
  }

  const root: SunburstNode = {
    name: "Enclivia",
    layer: "mocho",
    children: rings,
  };

  return hierarchy(root).sum((d) => d.value ?? 0);
}
