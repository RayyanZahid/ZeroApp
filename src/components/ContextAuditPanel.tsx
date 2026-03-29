"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import type { ContextUsed } from "@/lib/mojo";

const TOKEN_BUDGET = 6000;

interface ContextAuditPanelProps {
  context: ContextUsed | null;
}

function getBudgetColor(ratio: number): string {
  if (ratio > 0.95) return "bg-red-500";
  if (ratio > 0.8) return "bg-amber-500";
  return "bg-indigo-500";
}

export default function ContextAuditPanel({ context }: ContextAuditPanelProps) {
  const [expanded, setExpanded] = useState(false);

  if (!context) return null;

  const { retrievalTrace, tokenEstimate } = context;
  const budgetRatio = Math.min(tokenEstimate / TOKEN_BUDGET, 1);

  return (
    <div
      style={{
        borderBottom: "1px solid rgba(255,255,255,0.06)",
        background: "rgba(255,255,255,0.02)",
      }}
    >
      {/* Toggle header */}
      <button
        onClick={() => setExpanded((v) => !v)}
        className="flex items-center justify-between w-full px-5 py-2 text-left cursor-pointer group"
      >
        <div className="flex items-center gap-2">
          <motion.svg
            width="10"
            height="10"
            viewBox="0 0 10 10"
            fill="none"
            animate={{ rotate: expanded ? 90 : 0 }}
            transition={{ duration: 0.15 }}
            className="text-white/30 group-hover:text-white/50 transition-colors"
          >
            <path
              d="M3 1l4 4-4 4"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </motion.svg>
          <span className="text-[11px] font-medium text-white/40 group-hover:text-white/60 transition-colors">
            Context Audit
          </span>
        </div>
        <span className="text-[10px] font-mono text-white/30">
          L2: {retrievalTrace.l2Count} items · ~{tokenEstimate.toLocaleString()} tokens
        </span>
      </button>

      {/* Expandable content */}
      <AnimatePresence initial={false}>
        {expanded && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2, ease: "easeInOut" }}
            className="overflow-hidden"
          >
            <div className="px-5 pb-3 pt-1 flex flex-wrap gap-x-8 gap-y-3">
              {/* L0/L1/L2 Funnel */}
              <div className="space-y-1.5">
                <h4 className="text-[10px] uppercase tracking-wider text-white/25 font-semibold mb-1">
                  Retrieval Cascade
                </h4>
                <div
                  className="rounded-lg px-3 py-2 space-y-1.5"
                  style={{
                    background: "rgba(255,255,255,0.03)",
                    border: "1px solid rgba(255,255,255,0.05)",
                  }}
                >
                  <div className="flex items-center justify-between gap-6">
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] font-mono text-indigo-400/60">L0</span>
                      <span className="text-[11px] text-white/50">Scanned</span>
                    </div>
                    <span className="text-[11px] font-mono text-white/70">
                      {retrievalTrace.l0Count}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <div
                      className="h-px flex-1"
                      style={{ background: "rgba(255,255,255,0.06)" }}
                    />
                    <svg width="8" height="8" viewBox="0 0 8 8" fill="none">
                      <path
                        d="M4 1v6M2 5l2 2 2-2"
                        stroke="rgba(255,255,255,0.15)"
                        strokeWidth="1"
                        strokeLinecap="round"
                      />
                    </svg>
                    <div
                      className="h-px flex-1"
                      style={{ background: "rgba(255,255,255,0.06)" }}
                    />
                  </div>
                  <div className="flex items-center justify-between gap-6">
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] font-mono text-indigo-400/60">L1</span>
                      <span className="text-[11px] text-white/50">Ranked</span>
                    </div>
                    <span className="text-[11px] font-mono text-white/70">
                      {retrievalTrace.l1Count}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <div
                      className="h-px flex-1"
                      style={{ background: "rgba(255,255,255,0.06)" }}
                    />
                    <svg width="8" height="8" viewBox="0 0 8 8" fill="none">
                      <path
                        d="M4 1v6M2 5l2 2 2-2"
                        stroke="rgba(255,255,255,0.15)"
                        strokeWidth="1"
                        strokeLinecap="round"
                      />
                    </svg>
                    <div
                      className="h-px flex-1"
                      style={{ background: "rgba(255,255,255,0.06)" }}
                    />
                  </div>
                  <div className="flex items-center justify-between gap-6">
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] font-mono text-emerald-400/60">L2</span>
                      <span className="text-[11px] text-white/50">Selected</span>
                    </div>
                    <span className="text-[11px] font-mono text-emerald-400/80 font-semibold">
                      {retrievalTrace.l2Count}
                    </span>
                  </div>
                </div>
              </div>

              {/* Token Budget Bar */}
              <div className="min-w-[200px] flex-1">
                <h4 className="text-[10px] uppercase tracking-wider text-white/25 font-semibold mb-1">
                  Token Budget
                </h4>
                <div
                  className="rounded-lg px-3 py-2"
                  style={{
                    background: "rgba(255,255,255,0.03)",
                    border: "1px solid rgba(255,255,255,0.05)",
                  }}
                >
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="text-[11px] text-white/40">Used</span>
                    <span className="text-[11px] font-mono text-white/60">
                      ~{tokenEstimate.toLocaleString()} / 6,000 tokens
                    </span>
                  </div>
                  <div
                    className="h-1.5 rounded-full overflow-hidden"
                    style={{ background: "rgba(255,255,255,0.06)" }}
                  >
                    <div
                      className={`h-full rounded-full transition-all ${getBudgetColor(budgetRatio)}`}
                      style={{ width: `${budgetRatio * 100}%` }}
                    />
                  </div>
                </div>
              </div>

              {/* Facet Pills */}
              {retrievalTrace.facets.length > 0 && (
                <div>
                  <h4 className="text-[10px] uppercase tracking-wider text-white/25 font-semibold mb-1">
                    Search Facets
                  </h4>
                  <div className="flex flex-wrap gap-1.5">
                    {retrievalTrace.facets.map((facet, i) => (
                      <span
                        key={i}
                        className="inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-medium bg-indigo-500/10 text-indigo-400/70 border border-indigo-500/15"
                      >
                        {facet}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
