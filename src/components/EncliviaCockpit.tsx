"use client";

import React, { useEffect, useMemo, useState, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  loadMojo, resetMojo, archiveVaultItem, removeStateEntry,
  reviewChange, rollbackChange, reviewRecommendation, listSessions,
  getStalenessReport,
  type MojoState, type VaultItem, type StateEntry, type Recommendation, type StateChange,
  type SessionSummary, type StalenessReport, type CommitResult,
} from "@/lib/mojo";
import SessionView from "./SessionView";
import EncliviaRuntimeProvider from "./chat/EncliviaRuntimeProvider";
import ContextTreemap from "./ContextTreemap";
import ContextSunburst from "./ContextSunburst";
import ContextVizToggle from "./ContextVizToggle";

// ─── Error Boundary ─────────────────────────────────
class CockpitErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="fixed inset-0 flex flex-col items-center justify-center z-10 gap-3">
          <div className="text-red-400/60 text-sm">Something went wrong</div>
          <button
            onClick={() => this.setState({ hasError: false })}
            className="px-4 py-1.5 rounded-lg bg-white/[0.06] text-white/40 text-xs hover:text-white/60 transition-colors"
          >
            Retry
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

// ─── Animation constants ────────────────────────────
const ENTER = { opacity: 0, y: 12 };
const VISIBLE = { opacity: 1, y: 0 };
const STAGGER_DURATION = 0.2;

// ─── Glass Effect ────────────────────────────────────
function Glass({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={`relative overflow-hidden rounded-2xl ${className}`}
      style={{
        background: "rgba(255,255,255,0.04)",
        backdropFilter: "blur(24px)", WebkitBackdropFilter: "blur(24px)",
        border: "1px solid rgba(255,255,255,0.07)",
        boxShadow: "0 4px 32px rgba(0,0,0,0.4), inset 0 1px 0 rgba(255,255,255,0.05)",
      }}>
      {/* Top edge highlight */}
      <div className="absolute top-0 left-4 right-4 h-px"
        style={{ background: "linear-gradient(90deg, transparent, rgba(255,255,255,0.12), transparent)" }} />
      {children}
    </div>
  );
}

// ─── Category badges ─────────────────────────────────
const CATEGORY_COLORS: Record<string, string> = {
  goal: "bg-amber-500/15 text-amber-400/80 border-amber-500/20",
  priority: "bg-amber-500/15 text-amber-400/80 border-amber-500/20",
  project: "bg-indigo-500/15 text-indigo-400/80 border-indigo-500/20",
  constraint: "bg-red-500/15 text-red-400/80 border-red-500/20",
  preference: "bg-emerald-500/15 text-emerald-400/80 border-emerald-500/20",
  assumption: "bg-violet-500/15 text-violet-400/80 border-violet-500/20",
  "open-question": "bg-cyan-500/15 text-cyan-400/80 border-cyan-500/20",
  decision: "bg-rose-500/15 text-rose-400/80 border-rose-500/20",
  note: "bg-zinc-500/15 text-zinc-400/80 border-zinc-500/20",
  reference: "bg-sky-500/15 text-sky-400/80 border-sky-500/20",
};

function Badge({ category }: { category: string }) {
  const colors = CATEGORY_COLORS[category] || CATEGORY_COLORS.note;
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded-md text-xs font-medium border ${colors}`}>
      {category.replace("-", " ")}
    </span>
  );
}

function ConfidenceDot({ confidence }: { confidence: string }) {
  const color = confidence === "high" ? "bg-emerald-400" : confidence === "medium" ? "bg-amber-400" : "bg-red-400";
  return <span className={`w-1.5 h-1.5 rounded-full ${color} shrink-0`} title={`${confidence} confidence`} />;
}

// ─── Relative time ───────────────────────────────────
function relativeTime(dateStr: string): string {
  const diff = (Date.now() - new Date(dateStr).getTime()) / 1000;
  if (diff < 60) return "just now";
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  if (diff < 2592000) return `${Math.floor(diff / 86400)}d ago`;
  return `${Math.floor(diff / 2592000)}mo ago`;
}

// ─── Main Component ──────────────────────────────────
interface EncliviaCockpitProps {
  hasTools: boolean;
  activeView: string | null;
  onViewChange: (view: string | null) => void;
  onPendingCountChange?: (count: number) => void;
}

export default function EncliviaCockpit(props: EncliviaCockpitProps) {
  return (
    <CockpitErrorBoundary>
      <EncliviaCockpitInner {...props} />
    </CockpitErrorBoundary>
  );
}

function EncliviaCockpitInner({ hasTools, activeView, onViewChange, onPendingCountChange }: EncliviaCockpitProps) {
  const [mojo, setMojo] = useState<MojoState | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [staleness, setStaleness] = useState<StalenessReport | null>(null);
  const [vizMode, setVizMode] = useState<"treemap" | "sunburst">("treemap");

  useEffect(() => {
    let cancelled = false;
    loadMojo()
      .then(data => { if (!cancelled) { setMojo(data); setError(null); } })
      .catch(err => { if (!cancelled) setError(err.message); })
      .finally(() => { if (!cancelled) setLoading(false); });
    getStalenessReport()
      .then(report => { if (!cancelled) setStaleness(report); })
      .catch(() => { /* staleness is non-critical */ });
    return () => { cancelled = true; };
  }, []);

  const refetch = useCallback(() => {
    loadMojo().then(setMojo).catch(err => setError(err.message));
  }, []);

  const handleArchiveVault = useCallback(async (itemId: string) => {
    if (!mojo) return;
    setMojo({ ...mojo, vault: mojo.vault.map(v => v.id === itemId ? { ...v, archived: true, updatedAt: new Date().toISOString() } : v) });
    try { await archiveVaultItem(itemId); } catch { refetch(); }
  }, [mojo, refetch]);

  const handleRemoveState = useCallback(async (entryId: string) => {
    if (!mojo) return;
    setMojo({ ...mojo, state: mojo.state.filter(s => s.id !== entryId) });
    try { await removeStateEntry(entryId); } catch { refetch(); }
  }, [mojo, refetch]);

  const handleReviewChange = useCallback(async (changeId: string, accepted: boolean) => {
    if (!mojo) return;
    setMojo({ ...mojo, changes: mojo.changes.map(c => c.id === changeId ? { ...c, accepted } : c) });
    try {
      await reviewChange(changeId, accepted);
      refetch();
    } catch { refetch(); }
  }, [mojo, refetch]);

  const handleRollbackChange = useCallback(async (changeId: string) => {
    if (!mojo) return;
    setMojo({
      ...mojo,
      changes: mojo.changes.map(c =>
        c.id === changeId ? { ...c, appliedAt: null, accepted: null } : c
      ),
    });
    try {
      await rollbackChange(changeId);
      refetch();
    } catch { refetch(); }
  }, [mojo, refetch]);

  const handleReviewRec = useCallback(async (recId: string, status: "accepted" | "rejected") => {
    if (!mojo) return;
    setMojo({ ...mojo, recommendations: mojo.recommendations.map(r => r.id === recId ? { ...r, status } : r) });
    try { await reviewRecommendation(recId, status); } catch { refetch(); }
  }, [mojo, refetch]);

  const handleReset = useCallback(async () => {
    try { const fresh = await resetMojo(); setMojo(fresh); onViewChange(null); } catch { refetch(); }
  }, [refetch, onViewChange]);

  const handleSessionBack = useCallback(() => {
    onViewChange(null);
  }, [onViewChange]);

  const handleSessionCommit = useCallback((_result: CommitResult) => {
    refetch();
    onViewChange(null);
  }, [refetch, onViewChange]);

  const greeting = useMemo(() => {
    const h = new Date().getHours();
    return h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening";
  }, []);

  const activeVault = useMemo(() => mojo?.vault.filter(v => !v.archived) || [], [mojo]);
  const priorities = useMemo(() => mojo?.state.filter(s => s.category === "priority") || [], [mojo]);
  const projects = useMemo(() => mojo?.state.filter(s => s.category === "project") || [], [mojo]);
  const openQuestions = useMemo(() => mojo?.state.filter(s => s.category === "open-question") || [], [mojo]);
  const pendingChanges = useMemo(() => mojo?.changes.filter(c => c.accepted === null) || [], [mojo]);

  const pendingCount = pendingChanges.length;

  useEffect(() => {
    onPendingCountChange?.(pendingCount);
  }, [pendingCount, onPendingCountChange]);

  // Poll /api/mojo every 10s while context view is active; refetch on tab re-focus
  useEffect(() => {
    if (activeView !== "context") return;

    const interval = setInterval(() => {
      loadMojo()
        .then(data => { setMojo(data); setError(null); })
        .catch(err => setError(err.message));
    }, 10_000);

    const handleVisibility = () => {
      if (document.visibilityState === "visible") {
        loadMojo()
          .then(data => { setMojo(data); setError(null); })
          .catch(err => setError(err.message));
      }
    };
    document.addEventListener("visibilitychange", handleVisibility);

    return () => {
      clearInterval(interval);
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, [activeView]);

  if (loading) return (
    <div className="fixed inset-0 flex items-center justify-center z-10 pointer-events-none">
      <div className="text-white/20 text-sm animate-pulse">Loading Enclivia...</div>
    </div>
  );
  if (error) return (
    <div className="fixed inset-0 flex flex-col items-center justify-center z-10 gap-3">
      <div className="text-red-400/60 text-sm">Failed to connect to backend</div>
      <button onClick={() => { setLoading(true); setError(null); loadMojo().then(d => { setMojo(d); setError(null); }).catch(e => setError(e.message)).finally(() => setLoading(false)); }}
        className="px-4 py-1.5 rounded-lg bg-white/[0.06] text-white/40 text-xs hover:text-white/60 transition-colors">
        Retry
      </button>
    </div>
  );
  if (!mojo) return null;

  // When tools are open, show minimal watermark
  if (hasTools) {
    return (
      <div className="fixed inset-0 flex flex-col items-center justify-center pointer-events-none z-0">
        <motion.h1 className="text-[100px] font-extralight tracking-tight text-white/[0.03] select-none"
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 1 }}>
          enclivia
        </motion.h1>
      </div>
    );
  }

  // Session view — full width, runtime-managed thread list
  if (activeView === "session") {
    const hasPendingChanges = mojo ? mojo.changes.some(c => c.accepted === null) : false;
    return (
      <div className="fixed inset-0 z-10 flex">
        <EncliviaRuntimeProvider>
          <SessionView
            onBack={handleSessionBack}
            onCommit={handleSessionCommit}
            hasPendingChanges={hasPendingChanges}
          />
        </EncliviaRuntimeProvider>
      </div>
    );
  }

  // ─── No view selected: glass greeting card (centered upper half) ───
  if (activeView === null) {
    return (
      <div className="fixed inset-0 z-10 flex flex-col items-center justify-center cockpit-bg pointer-events-none"
        style={{ paddingBottom: "120px" }}>
        <motion.div
          className="pointer-events-auto w-full max-w-md px-6"
          initial={ENTER}
          animate={VISIBLE}
          transition={{ duration: STAGGER_DURATION, ease: "easeOut" }}
        >
          <Glass className="p-8 text-center">
            <h1 className="text-2xl font-semibold text-white/90 mb-2">{greeting}</h1>
            <p className="text-xs text-white/40 mb-6">
              {activeVault.length} vault items &middot; {mojo.state.length} state entries
              {pendingCount > 0 && (
                <span className="text-amber-400/60"> &middot; {pendingCount} pending</span>
              )}
            </p>
            {pendingCount > 0 ? (
              <button
                onClick={() => onViewChange("review")}
                className="px-5 py-2 rounded-xl bg-indigo-500/15 hover:bg-indigo-500/25 border border-indigo-500/25 text-sm text-indigo-300/90 font-medium transition-all"
              >
                Review {pendingCount} pending {pendingCount === 1 ? "change" : "changes"}
              </button>
            ) : (
              <button
                onClick={() => onViewChange("home")}
                className="px-5 py-2 rounded-xl bg-white/[0.06] hover:bg-white/[0.10] border border-white/[0.08] text-sm text-white/60 font-medium transition-all"
              >
                Open cockpit
              </button>
            )}
          </Glass>
        </motion.div>

        <button onClick={handleReset}
          className="fixed bottom-20 right-4 text-xs text-white/15 hover:text-white/40 transition-colors pointer-events-auto">
          reset state
        </button>
      </div>
    );
  }

  // ─── View is active: show back button + smaller greeting + view content ───
  return (
    <div className="fixed inset-0 z-10 flex flex-col items-center overflow-y-auto pb-32 pt-8 min-h-screen cockpit-bg">
      {/* Back button */}
      <motion.button
        onClick={() => onViewChange(null)}
        className="absolute top-6 left-6 flex items-center gap-1.5 text-white/30 hover:text-white/60 transition-colors z-20"
        initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: STAGGER_DURATION, delay: 0 }}
      >
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
          <path d="M10 12L6 8l4-4" />
        </svg>
        <span className="text-xs font-medium">Back</span>
      </motion.button>

      {/* Compact greeting */}
      <motion.div className="text-center mb-6 px-6"
        initial={ENTER} animate={VISIBLE} transition={{ duration: STAGGER_DURATION, delay: 0.05 }}>
        <h1 className="text-2xl font-semibold text-white/90 mb-0.5">{greeting}</h1>
        <p className="text-xs text-white/40">
          {activeVault.length} vault &middot; {mojo.state.length} state
          {pendingCount > 0 && <span className="text-amber-400/50"> &middot; {pendingCount} pending</span>}
        </p>
      </motion.div>

      {/* View content with enter animation */}
      <motion.div className="w-full px-6 lg:px-12"
        initial={ENTER} animate={VISIBLE} transition={{ duration: STAGGER_DURATION, delay: 0.1 }}>
        <AnimatePresence mode="wait">
          {activeView === "home" && <HomeView key="home" mojo={mojo} priorities={priorities} projects={projects} openQuestions={openQuestions} staleness={staleness} onNavigateReview={() => onViewChange("review")} />}
          {activeView === "vault" && <VaultView key="vault" vault={activeVault} onArchive={handleArchiveVault} />}
          {activeView === "state" && <StateView key="state" entries={mojo.state} onRemove={handleRemoveState} />}
          {activeView === "context" && <ContextView key="context" mojo={mojo} vizMode={vizMode} onVizModeChange={setVizMode} />}
          {activeView === "review" && <ReviewView key="review" mojo={mojo} onReviewChange={handleReviewChange} onRollbackChange={handleRollbackChange} onReviewRec={handleReviewRec} />}
          {activeView === "history" && <HistoryView key="history" />}
        </AnimatePresence>
      </motion.div>

      {/* Reset button */}
      <button onClick={handleReset}
        className="fixed bottom-20 right-4 text-xs text-white/15 hover:text-white/40 transition-colors">
        reset state
      </button>
    </div>
  );
}

// ─── Home View ───────────────────────────────────────
function HomeView({ mojo, priorities, projects, openQuestions, staleness, onNavigateReview }: {
  mojo: MojoState; priorities: StateEntry[]; projects: StateEntry[]; openQuestions: StateEntry[];
  staleness: StalenessReport | null;
  onNavigateReview: () => void;
}) {
  const totalStale = (staleness?.decayed_entries ?? 0) + (staleness?.flagged_vault_items ?? 0);

  return (
    <motion.div className="grid grid-cols-1 lg:grid-cols-[3fr_2fr] gap-6"
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      transition={{ duration: STAGGER_DURATION, delay: 0.15 }}>
      {/* Primary column */}
      <div className="space-y-4">
        {/* Staleness alert */}
        {totalStale > 0 && (
          <motion.div initial={ENTER} animate={VISIBLE} transition={{ duration: STAGGER_DURATION, delay: 0 }}>
            <button onClick={onNavigateReview} className="w-full text-left">
              <Glass>
                <div className="p-4 flex items-center gap-3">
                  <div className="w-2 h-2 rounded-full bg-amber-400 shrink-0 animate-pulse" />
                  <div className="flex-1 min-w-0">
                    <div className="text-sm text-amber-300/80 font-medium">
                      {totalStale} {totalStale === 1 ? "item needs" : "items need"} review due to staleness
                    </div>
                    <div className="text-xs text-white/40 mt-0.5">
                      {staleness!.decayed_entries > 0 && `${staleness!.decayed_entries} state ${staleness!.decayed_entries === 1 ? "entry" : "entries"} with decayed confidence`}
                      {staleness!.decayed_entries > 0 && staleness!.flagged_vault_items > 0 && " · "}
                      {staleness!.flagged_vault_items > 0 && `${staleness!.flagged_vault_items} vault ${staleness!.flagged_vault_items === 1 ? "item" : "items"} possibly outdated`}
                    </div>
                  </div>
                  <span className="text-xs text-amber-400/50 shrink-0">Review</span>
                </div>
              </Glass>
            </button>
          </motion.div>
        )}

        {/* Priorities */}
        <motion.div initial={ENTER} animate={VISIBLE} transition={{ duration: STAGGER_DURATION, delay: 0.05 }}>
          <Glass>
            <div className="p-5">
              <h3 className="text-xs font-semibold text-white/40 uppercase tracking-wider mb-3">Priorities</h3>
              <div className="space-y-2.5">
                {priorities.map(p => (
                  <div key={p.id} className="flex items-start gap-2.5">
                    <ConfidenceDot confidence={p.confidence} />
                    <div className="flex-1 min-w-0">
                      <div className="text-sm text-white/70 font-medium">{p.title}</div>
                      <div className="text-xs text-white/40 mt-0.5">{p.detail}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </Glass>
        </motion.div>

        {/* Active Projects + Open Questions side by side */}
        <motion.div initial={ENTER} animate={VISIBLE} transition={{ duration: STAGGER_DURATION, delay: 0.1 }}>
          <div className="grid grid-cols-2 gap-4">
            <Glass>
              <div className="p-5">
                <h3 className="text-xs font-semibold text-white/40 uppercase tracking-wider mb-3">Active Projects</h3>
                <div className="space-y-2">
                  {projects.map(p => (
                    <div key={p.id} className="flex items-start gap-2">
                      <div className="w-1.5 h-1.5 rounded-full bg-indigo-400 shrink-0 mt-1.5" />
                      <div>
                        <div className="text-sm text-white/70 font-medium">{p.title}</div>
                        <div className="text-xs text-white/40 mt-0.5">{p.detail}</div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </Glass>
            <Glass>
              <div className="p-5">
                <h3 className="text-xs font-semibold text-white/40 uppercase tracking-wider mb-3">Open Questions</h3>
                <div className="space-y-2">
                  {openQuestions.map(q => (
                    <div key={q.id} className="flex items-start gap-2">
                      <span className="text-cyan-400/50 text-xs mt-0.5 shrink-0">?</span>
                      <div className="text-sm text-white/70">{q.title}</div>
                    </div>
                  ))}
                </div>
              </div>
            </Glass>
          </div>
        </motion.div>
      </div>

      {/* Secondary column */}
      <div className="space-y-4">
        {/* Recommendations */}
        <motion.div initial={ENTER} animate={VISIBLE} transition={{ duration: STAGGER_DURATION, delay: 0.15 }}>
          <Glass>
            <div className="p-5">
              <h3 className="text-xs font-semibold text-white/40 uppercase tracking-wider mb-3">Recommended Next Actions</h3>
              <div className="space-y-3">
                {mojo.recommendations.filter(r => r.status === "pending").map((rec, i) => (
                  <div key={rec.id} className="group">
                    <div className="flex items-start gap-2.5">
                      <span className="text-xs text-indigo-400/60 font-mono mt-0.5 shrink-0">{i + 1}.</span>
                      <div className="flex-1 min-w-0">
                        <div className="text-sm text-white/70 font-medium">{rec.action}</div>
                        <div className="text-xs text-white/40 mt-1">{rec.rationale}</div>
                        {rec.uncertainty && (
                          <div className="text-xs text-amber-400/40 mt-1 flex items-center gap-1">
                            <span className="text-amber-400/50">!</span> {rec.uncertainty}
                          </div>
                        )}
                        {rec.contextRefs && rec.contextRefs.length > 0 && (
                          <div className="flex flex-wrap gap-1 mt-1.5">
                            {rec.contextRefs.map((ref, j) => (
                              <span key={j} className="inline-flex items-center px-1.5 py-0.5 rounded-md bg-zinc-700/60 text-xs text-white/40 leading-tight">
                                {ref}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </Glass>
        </motion.div>
      </div>
    </motion.div>
  );
}

// ─── Vault View ──────────────────────────────────────
function VaultView({ vault, onArchive }: { vault: VaultItem[]; onArchive: (id: string) => void }) {
  const [filter, setFilter] = useState<string>("all");
  const categories = useMemo(() => ["all", ...new Set(vault.map(v => v.category))], [vault]);
  const filtered = filter === "all" ? vault : vault.filter(v => v.category === filter);

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      transition={{ duration: STAGGER_DURATION }}>
      {/* Filter pills */}
      <div className="flex flex-wrap gap-1.5 mb-4">
        {categories.map(cat => (
          <button key={cat} onClick={() => setFilter(cat)}
            className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-all ${
              filter === cat ? "bg-white/[0.1] text-white/80" : "text-white/30 hover:text-white/50 hover:bg-white/[0.04]"
            }`}>
            {cat === "all" ? "All" : cat}
          </button>
        ))}
      </div>

      <div className="space-y-2">
        {filtered.map(item => (
          <Glass key={item.id}>
            <div className="p-4">
              <div className="flex items-center gap-2 mb-1.5">
                <Badge category={item.category} />
                {item.importance === "critical" && (
                  <span className="text-xs text-red-400/60 font-medium uppercase tracking-wider">critical</span>
                )}
                <span className="ml-auto text-xs text-white/40">{relativeTime(item.updatedAt)}</span>
              </div>
              <div className="text-sm text-white/70 font-medium mb-1">{item.title}</div>
              <div className="text-xs text-white/40 leading-relaxed">{item.body}</div>
              <div className="flex gap-2 mt-3 opacity-0 group-hover:opacity-100 transition-opacity">
                <button onClick={() => onArchive(item.id)}
                  className="text-xs text-white/40 hover:text-white/60 transition-colors">archive</button>
              </div>
            </div>
          </Glass>
        ))}
      </div>

      <p className="text-center text-xs text-white/40 mt-6">
        {vault.length} items in vault &middot; {vault.filter(v => v.importance === "critical").length} critical
      </p>
    </motion.div>
  );
}

// ─── State View (Mojo) ──────────────────────────────
function StateView({ entries, onRemove }: { entries: StateEntry[]; onRemove: (id: string) => void }) {
  const grouped = useMemo(() => {
    const groups: Record<string, StateEntry[]> = {};
    for (const e of entries) {
      (groups[e.category] ??= []).push(e);
    }
    return groups;
  }, [entries]);

  const categoryOrder = ["priority", "project", "constraint", "assumption", "open-question", "preference"];

  return (
    <motion.div className="space-y-4" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      transition={{ duration: STAGGER_DURATION }}>
      <div className="flex items-center justify-between mb-2">
        <p className="text-xs text-white/40">Structured state &middot; what the system currently believes is relevant</p>
      </div>

      {categoryOrder.filter(cat => grouped[cat]).map(cat => (
        <Glass key={cat}>
          <div className="p-4">
            <div className="flex items-center gap-2 mb-3">
              <Badge category={cat} />
              <span className="text-xs text-white/40">{grouped[cat].length} entries</span>
            </div>
            <div className="space-y-2.5">
              {grouped[cat].map(entry => (
                <div key={entry.id} className="flex items-start gap-2.5 group">
                  <ConfidenceDot confidence={entry.confidence} />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-sm text-white/70 font-medium">{entry.title}</span>
                      {entry.source === "inferred" && (
                        <span className="text-xs text-violet-400/40 font-medium">inferred</span>
                      )}
                      {entry.confidence === "low" && (
                        <span className="inline-flex items-center px-1.5 py-0.5 rounded-md bg-amber-500/10 border border-amber-500/20 text-xs text-amber-400/70 font-medium">
                          stale
                        </span>
                      )}
                    </div>
                    <div className="text-xs text-white/40 mt-0.5">{entry.detail}</div>
                    <div className="text-xs text-white/40 mt-0.5">updated {relativeTime(entry.updatedAt)}</div>
                  </div>
                  <button onClick={() => onRemove(entry.id)}
                    className="opacity-0 group-hover:opacity-100 text-xs text-red-400/40 hover:text-red-400/70 transition-all shrink-0">
                    remove
                  </button>
                </div>
              ))}
            </div>
          </div>
        </Glass>
      ))}
    </motion.div>
  );
}

// ─── Review View ─────────────────────────────────────
function ReviewView({ mojo, onReviewChange, onRollbackChange, onReviewRec }: {
  mojo: MojoState;
  onReviewChange: (id: string, accepted: boolean) => void;
  onRollbackChange: (id: string) => void;
  onReviewRec: (id: string, status: "accepted" | "rejected") => void;
}) {
  const pending = mojo.changes.filter(c => c.accepted === null);
  const applied = mojo.changes.filter(c => c.accepted === true && c.appliedAt);
  const accepted = mojo.changes.filter(c => c.accepted === true);
  const rejected = mojo.changes.filter(c => c.accepted === false);

  return (
    <motion.div className="space-y-4" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      transition={{ duration: STAGGER_DURATION }}>
      {/* Pending */}
      {pending.length > 0 && (
        <Glass>
          <div className="p-5">
            <h3 className="text-xs font-semibold text-amber-400/60 uppercase tracking-wider mb-3">Pending Review</h3>
            <div className="space-y-3">
              {pending.map(change => (
                <div key={change.id} className="flex items-start gap-3">
                  <div className={`w-1.5 h-1.5 rounded-full mt-1.5 shrink-0 ${
                    change.type === "added" ? "bg-emerald-400" : change.type === "updated" ? "bg-amber-400" : "bg-red-400"
                  }`} />
                  <div className="flex-1 min-w-0">
                    <div className="text-sm text-white/70 font-medium">{change.entryTitle}</div>
                    <div className="text-xs text-white/40 mt-0.5">{change.description}</div>
                    <div className="flex gap-2 mt-2">
                      <button onClick={() => onReviewChange(change.id, true)}
                        className="px-3 py-1 rounded-lg bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/20 text-emerald-400/70 text-xs font-medium transition-all">
                        Accept
                      </button>
                      <button onClick={() => onReviewChange(change.id, false)}
                        className="px-3 py-1 rounded-lg bg-red-500/10 hover:bg-red-500/20 border border-red-500/20 text-red-400/70 text-xs font-medium transition-all">
                        Reject
                      </button>
                    </div>
                  </div>
                  <span className="text-xs text-white/40 shrink-0">{relativeTime(change.timestamp)}</span>
                </div>
              ))}
            </div>
          </div>
        </Glass>
      )}

      {/* Recommendations */}
      <Glass>
        <div className="p-5">
          <h3 className="text-xs font-semibold text-white/40 uppercase tracking-wider mb-3">Recommendations</h3>
          <div className="space-y-3">
            {mojo.recommendations.map(rec => (
              <div key={rec.id} className="flex items-start gap-3 group">
                <div className={`w-1.5 h-1.5 rounded-full mt-1.5 shrink-0 ${
                  rec.status === "accepted" ? "bg-emerald-400" : rec.status === "rejected" ? "bg-red-400" : "bg-white/20"
                }`} />
                <div className="flex-1 min-w-0">
                  <div className={`text-sm font-medium ${rec.status === "rejected" ? "text-white/30 line-through" : "text-white/70"}`}>
                    {rec.action}
                  </div>
                  {rec.contextRefs && rec.contextRefs.length > 0 && (
                    <div className="flex flex-wrap gap-1 mt-1">
                      {rec.contextRefs.map((ref, j) => (
                        <span key={j} className="inline-flex items-center px-1.5 py-0.5 rounded-md bg-zinc-700/60 text-xs text-white/40 leading-tight">
                          {ref}
                        </span>
                      ))}
                    </div>
                  )}
                  {rec.status === "pending" && (
                    <div className="flex gap-2 mt-2">
                      <button onClick={() => onReviewRec(rec.id, "accepted")}
                        className="px-2.5 py-0.5 rounded-lg bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/20 text-emerald-400/60 text-xs font-medium transition-all">
                        Accept
                      </button>
                      <button onClick={() => onReviewRec(rec.id, "rejected")}
                        className="px-2.5 py-0.5 rounded-lg bg-red-500/10 hover:bg-red-500/20 border border-red-500/20 text-red-400/60 text-xs font-medium transition-all">
                        Reject
                      </button>
                    </div>
                  )}
                </div>
                <span className="text-xs text-white/40 shrink-0 uppercase">{rec.status}</span>
              </div>
            ))}
          </div>
        </div>
      </Glass>

      {/* Applied changes (with undo) */}
      {applied.length > 0 && (
        <Glass>
          <div className="p-5">
            <h3 className="text-xs font-semibold text-emerald-400/60 uppercase tracking-wider mb-3">Applied</h3>
            <div className="space-y-3">
              {applied.sort((a, b) => new Date(b.appliedAt || 0).getTime() - new Date(a.appliedAt || 0).getTime()).map(change => (
                <div key={change.id} className="flex items-start gap-3">
                  <div className={`w-1.5 h-1.5 rounded-full mt-1.5 shrink-0 ${
                    change.type === "added" ? "bg-emerald-400/60" : change.type === "updated" ? "bg-amber-400/60" : "bg-red-400/60"
                  }`} />
                  <div className="flex-1 min-w-0">
                    <div className="text-sm text-white/70 font-medium">{change.entryTitle}</div>
                    <div className="text-xs text-white/40 mt-0.5">{change.description}</div>
                    {change.appliedAt && (
                      <div className="text-xs text-white/40 mt-0.5">
                        applied {relativeTime(change.appliedAt)}
                      </div>
                    )}
                    <button onClick={() => onRollbackChange(change.id)}
                      className="mt-1.5 px-2.5 py-0.5 rounded-lg bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/20 text-amber-400/60 text-xs font-medium transition-all">
                      Undo
                    </button>
                  </div>
                  <span className="text-xs text-white/40 shrink-0">{relativeTime(change.timestamp)}</span>
                </div>
              ))}
            </div>
          </div>
        </Glass>
      )}

      {/* History */}
      {(accepted.length > 0 || rejected.length > 0) && (
        <Glass>
          <div className="p-5">
            <h3 className="text-xs font-semibold text-white/40 uppercase tracking-wider mb-3">History</h3>
            <div className="space-y-2">
              {[...accepted, ...rejected].sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()).map(change => (
                <div key={change.id} className="flex items-center gap-2.5">
                  <div className={`w-1.5 h-1.5 rounded-full shrink-0 ${change.accepted ? "bg-emerald-400/60" : "bg-red-400/60"}`} />
                  <span className="text-xs text-white/40 flex-1">{change.entryTitle}</span>
                  <span className="text-xs text-white/40">{change.accepted ? "accepted" : "rejected"}</span>
                  <span className="text-xs text-white/40">{relativeTime(change.timestamp)}</span>
                </div>
              ))}
            </div>
          </div>
        </Glass>
      )}

      {pending.length === 0 && accepted.length === 0 && rejected.length === 0 && (
        <div className="text-center py-12 text-white/40 text-sm">
          No state changes to review yet. Start a work session to generate updates.
        </div>
      )}
    </motion.div>
  );
}

// ─── Context View ─────────────────────────────────────
function ContextView({ mojo, vizMode, onVizModeChange }: {
  mojo: MojoState;
  vizMode: "treemap" | "sunburst";
  onVizModeChange: (m: "treemap" | "sunburst") => void;
}) {
  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      transition={{ duration: STAGGER_DURATION }}>
      <Glass className="p-5">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-xs font-semibold text-white/40 uppercase tracking-wider">Context Visualization</h3>
          <ContextVizToggle mode={vizMode} onChange={onVizModeChange} />
        </div>
        {vizMode === "treemap" ? (
          <ContextTreemap state={mojo} className="h-[400px]" />
        ) : (
          <ContextSunburst state={mojo} className="h-[400px]" />
        )}
      </Glass>
    </motion.div>
  );
}

// ─── History View ─────────────────────────────────────
function HistoryView() {
  const [sessions, setSessions] = useState<SessionSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    listSessions("committed")
      .then(data => { if (!cancelled) { setSessions(data); setError(null); } })
      .catch(err => { if (!cancelled) setError(err.message); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, []);

  if (loading) {
    return (
      <motion.div className="text-center py-12" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
        transition={{ duration: STAGGER_DURATION }}>
        <div className="text-white/40 text-sm animate-pulse">Loading sessions...</div>
      </motion.div>
    );
  }

  if (error) {
    return (
      <motion.div className="text-center py-12" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
        transition={{ duration: STAGGER_DURATION }}>
        <div className="text-red-400/60 text-sm">Failed to load sessions: {error}</div>
      </motion.div>
    );
  }

  if (sessions.length === 0) {
    return (
      <motion.div className="text-center py-12" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
        transition={{ duration: STAGGER_DURATION }}>
        <div className="text-white/40 text-sm">No committed sessions yet. Start and commit a work session to see it here.</div>
      </motion.div>
    );
  }

  return (
    <motion.div className="space-y-2" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      transition={{ duration: STAGGER_DURATION }}>
      <p className="text-xs text-white/40 mb-4">Committed work sessions &middot; {sessions.length} total</p>

      {sessions.map(session => {
        const isExpanded = expandedId === session.id;
        return (
          <Glass key={session.id}>
            <button
              onClick={() => setExpandedId(isExpanded ? null : session.id)}
              className="w-full text-left p-4 transition-colors hover:bg-white/[0.02]"
            >
              <div className="flex items-center gap-3">
                <div className="flex-1 min-w-0">
                  <div className="text-sm text-white/70 font-medium truncate">
                    {session.title || "Untitled session"}
                  </div>
                  <div className="text-xs text-white/40 mt-0.5">
                    {new Date(session.startedAt).toLocaleDateString("en-US", {
                      month: "short", day: "numeric", year: "numeric",
                      hour: "2-digit", minute: "2-digit",
                    })}
                  </div>
                </div>
                <span className="text-xs text-white/40 shrink-0">
                  {relativeTime(session.committedAt || session.startedAt)}
                </span>
                <svg
                  className={`w-3.5 h-3.5 text-white/20 shrink-0 transition-transform ${isExpanded ? "rotate-180" : ""}`}
                  fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}
                >
                  <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
                </svg>
              </div>
            </button>

            <AnimatePresence>
              {isExpanded && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: "auto", opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: STAGGER_DURATION }}
                  className="overflow-hidden"
                >
                  <div className="px-4 pb-4 pt-1 border-t border-white/[0.05]">
                    {session.summary ? (
                      <div className="text-sm text-white/70 leading-relaxed mt-2">
                        {session.summary}
                      </div>
                    ) : (
                      <div className="text-xs text-white/40 italic mt-2">No summary available</div>
                    )}
                    <div className="flex items-center gap-4 mt-3 text-xs text-white/40">
                      <span>Status: <span className="text-emerald-400/60">{session.status}</span></span>
                      {session.committedAt && (
                        <span>Committed: {new Date(session.committedAt).toLocaleDateString("en-US", {
                          month: "short", day: "numeric", hour: "2-digit", minute: "2-digit",
                        })}</span>
                      )}
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </Glass>
        );
      })}
    </motion.div>
  );
}
