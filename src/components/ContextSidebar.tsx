"use client";

import { motion, AnimatePresence } from "framer-motion";
import type { ContextUsed } from "@/lib/mojo";

interface ContextSidebarProps {
  context: ContextUsed | null;
  visible: boolean;
  onClose: () => void;
}

// ─── Category colors (match EncliviaCockpit) ─────────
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

// ─── Confidence dot ──────────────────────────────────
function ConfidenceDot({ confidence }: { confidence: string }) {
  const color = confidence === "high" ? "bg-emerald-400" : confidence === "medium" ? "bg-amber-400" : "bg-red-400";
  return <span className={`w-1.5 h-1.5 rounded-full ${color} shrink-0`} title={`${confidence} confidence`} />;
}

// ─── Section wrapper ─────────────────────────────────
function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="mb-5">
      <h4 className="text-[10px] uppercase tracking-wider text-white/25 font-semibold mb-2 px-1">
        {title}
      </h4>
      {children}
    </div>
  );
}

// ─── Main Component ──────────────────────────────────
export default function ContextSidebar({ context, visible, onClose }: ContextSidebarProps) {
  return (
    <AnimatePresence>
      {visible && context && (
        <>
          {/* Overlay */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 z-40"
            style={{ background: "rgba(0,0,0,0.3)" }}
            onClick={onClose}
          />

          {/* Panel */}
          <motion.div
            initial={{ x: "100%", opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: "100%", opacity: 0 }}
            transition={{ type: "spring", damping: 28, stiffness: 300 }}
            className="fixed top-0 right-0 bottom-0 z-50 w-72 overflow-hidden"
            style={{
              background: "rgba(12,12,12,0.92)",
              backdropFilter: "blur(32px)", WebkitBackdropFilter: "blur(32px)",
              borderLeft: "1px solid rgba(255,255,255,0.06)",
              boxShadow: "-8px 0 40px rgba(0,0,0,0.5)",
            }}
          >
            {/* Top edge highlight */}
            <div className="absolute top-0 left-4 right-4 h-px"
              style={{ background: "linear-gradient(90deg, transparent, rgba(255,255,255,0.08), transparent)" }} />

            {/* Header */}
            <div className="flex items-center justify-between px-4 py-3.5"
              style={{ borderBottom: "1px solid rgba(255,255,255,0.06)" }}
            >
              <h3 className="text-xs font-semibold text-white/60 tracking-wide">Context Used</h3>
              <button
                onClick={onClose}
                className="flex items-center justify-center w-6 h-6 rounded-md text-white/30 hover:text-white/60 hover:bg-white/5 transition-all cursor-pointer"
              >
                <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
                  <path d="M2 2l8 8M10 2l-8 8" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                </svg>
              </button>
            </div>

            {/* Content */}
            <div className="overflow-y-auto h-full px-4 py-4 pb-20"
              style={{ scrollbarWidth: "thin", scrollbarColor: "rgba(255,255,255,0.06) transparent" }}
            >
              {/* ─── Retrieval Trace ──────────────── */}
              <Section title="Retrieval Cascade">
                <div className="rounded-xl px-3 py-2.5 space-y-2"
                  style={{
                    background: "rgba(255,255,255,0.03)",
                    border: "1px solid rgba(255,255,255,0.05)",
                  }}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] font-mono text-indigo-400/60">L0</span>
                      <span className="text-[11px] text-white/50">Scanned</span>
                    </div>
                    <span className="text-[11px] font-mono text-white/70">{context.retrievalTrace.l0Count}</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <div className="h-px flex-1" style={{ background: "rgba(255,255,255,0.06)" }} />
                    <svg width="8" height="8" viewBox="0 0 8 8" fill="none">
                      <path d="M4 1v6M2 5l2 2 2-2" stroke="rgba(255,255,255,0.15)" strokeWidth="1" strokeLinecap="round" />
                    </svg>
                    <div className="h-px flex-1" style={{ background: "rgba(255,255,255,0.06)" }} />
                  </div>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] font-mono text-indigo-400/60">L1</span>
                      <span className="text-[11px] text-white/50">Filtered</span>
                    </div>
                    <span className="text-[11px] font-mono text-white/70">{context.retrievalTrace.l1Count}</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <div className="h-px flex-1" style={{ background: "rgba(255,255,255,0.06)" }} />
                    <svg width="8" height="8" viewBox="0 0 8 8" fill="none">
                      <path d="M4 1v6M2 5l2 2 2-2" stroke="rgba(255,255,255,0.15)" strokeWidth="1" strokeLinecap="round" />
                    </svg>
                    <div className="h-px flex-1" style={{ background: "rgba(255,255,255,0.06)" }} />
                  </div>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] font-mono text-emerald-400/60">L2</span>
                      <span className="text-[11px] text-white/50">Loaded</span>
                    </div>
                    <span className="text-[11px] font-mono text-emerald-400/80 font-semibold">{context.retrievalTrace.l2Count}</span>
                  </div>
                </div>
              </Section>

              {/* ─── Search Facets ────────────────── */}
              {context.retrievalTrace.facets.length > 0 && (
                <Section title="Search Facets">
                  <div className="flex flex-wrap gap-1.5">
                    {context.retrievalTrace.facets.map((facet, i) => (
                      <span
                        key={i}
                        className="inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-medium bg-indigo-500/10 text-indigo-400/70 border border-indigo-500/15"
                      >
                        {facet}
                      </span>
                    ))}
                  </div>
                </Section>
              )}

              {/* ─── Vault Items ──────────────────── */}
              {context.vaultItems.length > 0 && (
                <Section title={`Vault Items (${context.vaultItems.length})`}>
                  <div className="space-y-1.5">
                    {context.vaultItems.map((item, i) => {
                      const colors = CATEGORY_COLORS[item.category] || CATEGORY_COLORS.note;
                      return (
                        <div key={i} className="flex items-center gap-2 px-2 py-1.5 rounded-lg"
                          style={{ background: "rgba(255,255,255,0.02)" }}
                        >
                          <span className={`inline-flex items-center px-1.5 py-0.5 rounded text-[9px] font-medium border ${colors}`}>
                            {item.category.replace("-", " ")}
                          </span>
                          <span className="text-[11px] text-white/60 truncate flex-1">{item.title}</span>
                          {item.importance && (
                            <span className={`text-[9px] font-medium ${
                              item.importance === "critical" ? "text-red-400/60" :
                              item.importance === "high" ? "text-amber-400/60" : "text-white/25"
                            }`}>
                              {item.importance}
                            </span>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </Section>
              )}

              {/* ─── State Summary ────────────────── */}
              {context.stateSummary.length > 0 && (
                <Section title={`State Entries (${context.stateSummary.length})`}>
                  <div className="space-y-1.5">
                    {context.stateSummary.map((entry, i) => {
                      const colors = CATEGORY_COLORS[entry.category] || CATEGORY_COLORS.note;
                      return (
                        <div key={i} className="flex items-center gap-2 px-2 py-1.5 rounded-lg"
                          style={{ background: "rgba(255,255,255,0.02)" }}
                        >
                          <ConfidenceDot confidence={entry.confidence} />
                          <span className={`inline-flex items-center px-1.5 py-0.5 rounded text-[9px] font-medium border ${colors}`}>
                            {entry.category.replace("-", " ")}
                          </span>
                          <span className="text-[11px] text-white/60 truncate flex-1">{entry.title}</span>
                        </div>
                      );
                    })}
                  </div>
                </Section>
              )}

              {/* ─── Recent Changes ───────────────── */}
              {context.recentChanges.length > 0 && (
                <Section title={`Recent Changes (${context.recentChanges.length})`}>
                  <div className="space-y-1.5">
                    {context.recentChanges.map((change, i) => {
                      const typeColor =
                        change.type === "added" ? "text-emerald-400/70" :
                        change.type === "updated" ? "text-amber-400/70" :
                        change.type === "removed" ? "text-red-400/70" : "text-white/40";
                      return (
                        <div key={i} className="px-2 py-1.5 rounded-lg"
                          style={{ background: "rgba(255,255,255,0.02)" }}
                        >
                          <div className="flex items-center gap-1.5">
                            <span className={`text-[9px] font-semibold uppercase tracking-wider ${typeColor}`}>
                              {change.type}
                            </span>
                            <span className="text-[11px] text-white/60 truncate">{change.entryTitle}</span>
                          </div>
                          <p className="text-[10px] text-white/30 mt-0.5 truncate">{change.description}</p>
                        </div>
                      );
                    })}
                  </div>
                </Section>
              )}

              {/* ─── Token Estimate ───────────────── */}
              <Section title="Token Budget">
                <div className="flex items-center justify-between px-3 py-2 rounded-xl"
                  style={{
                    background: "rgba(255,255,255,0.03)",
                    border: "1px solid rgba(255,255,255,0.05)",
                  }}
                >
                  <span className="text-[11px] text-white/40">Context injected</span>
                  <span className="text-[11px] font-mono text-white/60">
                    ~{context.tokenEstimate.toLocaleString()} tokens
                  </span>
                </div>
              </Section>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
