"use client";

import { useState, useCallback, useEffect } from "react";
import { motion } from "framer-motion";
import ContextSidebar from "./ContextSidebar";
import ContextAuditPanel from "./ContextAuditPanel";
import Thread from "./chat/Thread";
import ThreadListSidebar from "./chat/ThreadListSidebar";
import { useThreadListItemRuntime } from "@assistant-ui/react";
import { getSession, commitSession, type ContextUsed, type CommitResult } from "@/lib/mojo";

interface SessionViewProps {
  onBack: () => void;
  onCommit: (result: CommitResult) => void;
  hasPendingChanges: boolean;
}

function CommitButton({ onCommit, hasPendingChanges }: { onCommit: (result: CommitResult) => void; hasPendingChanges: boolean }) {
  const threadListItem = useThreadListItemRuntime();
  const [committing, setCommitting] = useState(false);
  const [result, setResult] = useState<CommitResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleCommit = useCallback(async () => {
    const sessionId = threadListItem.getState().remoteId;
    if (!sessionId) return;
    setCommitting(true);
    setError(null);
    try {
      const data = await commitSession(sessionId);
      setResult(data);
      setTimeout(() => onCommit(data), 4000);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Commit failed");
    } finally {
      setCommitting(false);
    }
  }, [threadListItem, onCommit]);

  if (result) {
    return (
      <div className="flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-[11px] font-medium bg-emerald-500/10 border border-emerald-500/20 text-emerald-300">
        <svg width="14" height="14" viewBox="0 0 16 16" fill="none">
          <path d="M3 8.5L6.5 12L13 4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        <div className="flex flex-col">
          <span className="font-semibold">Committed</span>
          <span className="text-emerald-300/60">
            {result.memoriesExtracted} memories &middot; {result.recommendationsGenerated} recommendations
          </span>
          {result.summary && (
            <span className="text-emerald-300/40 truncate max-w-[200px]">
              {result.summary.length > 100 ? result.summary.slice(0, 100) + "..." : result.summary}
            </span>
          )}
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-[11px] font-medium bg-red-500/10 border border-red-500/20 text-red-300">
        <span>Error: {error}</span>
      </div>
    );
  }

  return (
    <button
      onClick={handleCommit}
      disabled={committing || !hasPendingChanges}
      className={`px-3.5 py-1.5 rounded-lg text-[11px] font-medium transition-all border ${
        committing || !hasPendingChanges
          ? "bg-white/3 text-white/15 border-white/5 cursor-not-allowed"
          : "bg-white/3 text-white/20 border-white/5 cursor-pointer hover:bg-white/5 hover:text-white/30"
      }`}
    >
      {committing ? (
        <span className="flex items-center gap-1.5">
          <motion.span
            className="w-3 h-3 border border-indigo-400/50 border-t-indigo-400 rounded-full inline-block"
            animate={{ rotate: 360 }}
            transition={{ duration: 0.8, repeat: Infinity, ease: "linear" }}
          />
          Committing...
        </span>
      ) : (
        "Commit Changes"
      )}
    </button>
  );
}

export default function SessionView({ onBack, onCommit, hasPendingChanges }: SessionViewProps) {
  const [sidebarVisible, setSidebarVisible] = useState(false);
  const [contextUsed, setContextUsed] = useState<ContextUsed | null>(null);
  const threadListItem = useThreadListItemRuntime();

  useEffect(() => {
    const remoteId = threadListItem.getState().remoteId;
    if (!remoteId) return;
    getSession(remoteId).then((detail) => {
      setContextUsed(detail.session.contextUsed ?? null);
    }).catch(() => {});
  }, [threadListItem]);

  return (
    <div className="flex h-full w-full">
      <ThreadListSidebar />

      {/* Main session area */}
      <div className="flex flex-col flex-1 min-w-0">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3 shrink-0"
          style={{ borderBottom: "1px solid rgba(255,255,255,0.06)" }}
        >
          <div className="flex items-center gap-3">
            <button
              onClick={onBack}
              className="flex items-center justify-center w-8 h-8 rounded-lg text-white/40 hover:text-white/70 hover:bg-white/5 transition-all cursor-pointer"
            >
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                <path d="M10 12L6 8L10 4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>
            <div>
              <h2 className="text-sm font-medium text-white/80">Work Session</h2>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setSidebarVisible(v => !v)}
              className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[11px] font-medium transition-all cursor-pointer ${
                sidebarVisible
                  ? "bg-indigo-500/15 text-indigo-400 border border-indigo-500/25"
                  : "text-white/35 hover:text-white/55 hover:bg-white/5 border border-transparent"
              }`}
            >
              <svg width="14" height="14" viewBox="0 0 16 16" fill="none">
                <path d="M2 4h12M2 8h12M2 12h8" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
              </svg>
              Context
            </button>

            <CommitButton onCommit={onCommit} hasPendingChanges={hasPendingChanges} />
          </div>
        </div>

        {/* Context Audit Panel */}
        <ContextAuditPanel context={contextUsed} />

        {/* Thread — primary content area */}
        <Thread />
      </div>

      {/* Context Sidebar */}
      <ContextSidebar
        context={contextUsed}
        visible={sidebarVisible}
        onClose={() => setSidebarVisible(false)}
      />
    </div>
  );
}
