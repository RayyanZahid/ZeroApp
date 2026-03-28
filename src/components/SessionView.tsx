"use client";

import { useState, useCallback } from "react";
import { motion } from "framer-motion";
import ContextSidebar from "./ContextSidebar";
import type { ContextUsed } from "@/lib/mojo";
import Thread from "./chat/Thread";
import EncliviaRuntimeProvider from "./chat/EncliviaRuntimeProvider";

interface SessionViewProps {
  sessionId: string;
  onBack: () => void;
  onCommit: () => void;
  contextUsed: ContextUsed | null;
}

export default function SessionView({ sessionId, onBack, onCommit, contextUsed }: SessionViewProps) {
  const [committing, setCommitting] = useState(false);
  const [sidebarVisible, setSidebarVisible] = useState(false);

  const handleCommit = useCallback(async () => {
    setCommitting(true);
    try {
      const res = await fetch(`/api/mojo/sessions/${sessionId}/commit`, { method: "POST" });
      if (res.ok) {
        onCommit();
      }
    } finally {
      setCommitting(false);
    }
  }, [sessionId, onCommit]);

  return (
    <div className="flex h-full w-full">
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
              <span className="text-[10px] text-white/25 font-mono">{sessionId.slice(0, 8)}</span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {contextUsed && (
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
            )}

            <button
              onClick={handleCommit}
              disabled={committing}
              className="px-3.5 py-1.5 rounded-lg text-[11px] font-medium transition-all cursor-pointer bg-white/3 text-white/20 border border-white/5"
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
          </div>
        </div>

        {/* Thread — primary content area */}
        <EncliviaRuntimeProvider sessionId={sessionId} key={sessionId}>
          <Thread />
        </EncliviaRuntimeProvider>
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
