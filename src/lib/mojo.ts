/**
 * Mojo — Durable state layer for Enclivia
 * Persists structured user state + vault items via backend API.
 */

export interface VaultItem {
  id: string;
  category: "goal" | "preference" | "constraint" | "project" | "decision" | "note" | "reference";
  title: string;
  body: string;
  importance: "critical" | "high" | "normal";
  createdAt: string;
  updatedAt: string;
  archived: boolean;
}

export interface StateEntry {
  id: string;
  category: "priority" | "project" | "constraint" | "assumption" | "open-question" | "preference";
  title: string;
  detail: string;
  confidence: "high" | "medium" | "low";
  source: "user" | "inferred";
  updatedAt: string;
}

export interface StateChange {
  id: string;
  type: "added" | "updated" | "removed";
  entryTitle: string;
  description: string;
  timestamp: string;
  accepted: boolean | null; // null = pending review
  payload: Record<string, unknown> | null;
  appliedAt: string | null;
  rollbackPayload: Record<string, unknown> | null;
  sessionId: string | null;
}

export interface Recommendation {
  id: string;
  action: string;
  rationale: string;
  uncertainty: string;
  relevance: "high" | "medium";
  status: "pending" | "accepted" | "rejected" | "irrelevant";
  contextRefs: string[];
  createdAt: string;
}

export interface StalenessReport {
  decayed_entries: number;
  flagged_vault_items: number;
  proposals_created: number;
}

export interface MojoState {
  vault: VaultItem[];
  state: StateEntry[];
  changes: StateChange[];
  recommendations: Recommendation[];
  lastSessionAt: string | null;
}

export async function loadMojo(): Promise<MojoState> {
  const res = await fetch("/api/mojo");
  if (!res.ok) throw new Error(`Failed to load: ${res.status}`);
  return res.json();
}

export async function resetMojo(): Promise<MojoState> {
  const res = await fetch("/api/mojo/reset", { method: "POST" });
  if (!res.ok) throw new Error(`Failed to reset: ${res.status}`);
  return res.json();
}

export async function archiveVaultItem(id: string): Promise<void> {
  const res = await fetch(`/api/mojo/vault/${id}`, { method: "DELETE" });
  if (!res.ok) throw new Error(`Failed to archive: ${res.status}`);
}

export async function removeStateEntry(id: string): Promise<void> {
  const res = await fetch(`/api/mojo/state/${id}`, { method: "DELETE" });
  if (!res.ok) throw new Error(`Failed to remove: ${res.status}`);
}

export async function reviewChange(id: string, accepted: boolean): Promise<void> {
  const res = await fetch(`/api/mojo/changes/${id}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ accepted }),
  });
  if (!res.ok) throw new Error(`Failed to review: ${res.status}`);
}

export async function rollbackChange(id: string): Promise<StateChange> {
  const res = await fetch(`/api/mojo/changes/${id}`, {
    method: "POST",
  });
  if (!res.ok) throw new Error(`Failed to rollback: ${res.status}`);
  return res.json();
}

export async function reviewRecommendation(id: string, status: "accepted" | "rejected" | "irrelevant"): Promise<void> {
  const res = await fetch(`/api/mojo/recommendations/${id}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ status }),
  });
  if (!res.ok) throw new Error(`Failed to review: ${res.status}`);
}

// ── Session types ─────────────────────────────────────

export interface SessionSummary {
  id: string;
  title: string | null;
  startedAt: string;
  committedAt: string | null;
  summary: string | null;
  status: string;
  contextUsed: ContextUsed | null;
}

export interface SessionMessage {
  id: string;
  role: "user" | "assistant" | "system";
  content: string;
  createdAt: string;
}

export interface SessionDetail {
  session: SessionSummary;
  messages: SessionMessage[];
}

export interface ContextUsed {
  vaultItems: Array<{ title: string; category: string; importance?: string }>;
  stateSummary: Array<{ title: string; category: string; confidence: string }>;
  recentChanges: Array<{ entryTitle: string; type: string; description: string }>;
  retrievalTrace: {
    l0Count: number;
    l1Count: number;
    l2Count: number;
    facets: string[];
  };
  tokenEstimate: number;
}

export interface CreateSessionResult {
  session: SessionSummary;
  contextUsed: ContextUsed | null;
}

export interface CommitResult {
  memoriesExtracted: number;
  recommendationsGenerated: number;
  summary: string;
}

// ── Session API ───────────────────────────────────────

export async function createSession(title?: string): Promise<CreateSessionResult> {
  const res = await fetch("/api/mojo/sessions", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ title: title || null }),
  });
  if (!res.ok) throw new Error(`Failed to create session: ${res.status}`);
  return res.json();
}

export async function listSessions(status?: string): Promise<SessionSummary[]> {
  const url = status
    ? `/api/mojo/sessions?status=${encodeURIComponent(status)}`
    : "/api/mojo/sessions";
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Failed to list sessions: ${res.status}`);
  return res.json();
}

export async function getSession(id: string): Promise<SessionDetail> {
  const res = await fetch(`/api/mojo/sessions/${id}`);
  if (!res.ok) throw new Error(`Failed to get session: ${res.status}`);
  return res.json();
}

export async function commitSession(id: string): Promise<CommitResult> {
  const res = await fetch(`/api/mojo/sessions/${id}/commit`, { method: "POST" });
  if (!res.ok) throw new Error(`Failed to commit session: ${res.status}`);
  return res.json();
}

// ── Staleness / Decay ─────────────────────────────────

export async function getStalenessReport(): Promise<StalenessReport> {
  const res = await fetch("/api/mojo/state/staleness");
  if (!res.ok) throw new Error(`Failed to get staleness report: ${res.status}`);
  return res.json();
}
