"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";

interface HistoryEntry {
  id: number;
  prompt: string;
  title: string;
  timestamp: number;
}

function timeAgo(ts: number): string {
  const diff = Math.floor((Date.now() - ts) / 1000);
  if (diff < 60) return "just now";
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  return `${Math.floor(diff / 3600)}h ago`;
}

export default function History({
  entries,
  onSelect,
  onClear,
}: {
  entries: HistoryEntry[];
  onSelect: (prompt: string) => void;
  onClear: () => void;
}) {
  const [isOpen, setIsOpen] = useState(true);

  return (
    <div
      className={`h-full flex flex-col bg-white/[0.02] border-r border-white/[0.06] transition-all duration-300 ${
        isOpen ? "w-64" : "w-10"
      }`}
    >
      {/* Toggle */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center justify-center h-10 text-white/30 hover:text-white/60 transition-colors text-xs border-b border-white/[0.06] shrink-0"
      >
        {isOpen ? "\u2039" : "\u203A"}
      </button>

      {isOpen && (
        <>
          {/* Header */}
          <div className="flex items-center justify-between px-3 py-2 border-b border-white/[0.06] shrink-0">
            <span className="text-white/40 text-[11px] font-medium uppercase tracking-wider">
              History
            </span>
            {entries.length > 0 && (
              <button
                onClick={onClear}
                className="text-white/20 hover:text-white/40 text-[10px] transition-colors"
              >
                clear
              </button>
            )}
          </div>

          {/* Entries */}
          <div className="flex-1 overflow-y-auto overflow-x-hidden">
            {entries.length === 0 && (
              <p className="text-white/15 text-xs px-3 py-4 text-center">
                Tools you create appear here
              </p>
            )}

            <AnimatePresence>
              {entries.map((entry) => (
                <motion.button
                  key={entry.id}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  transition={{ duration: 0.2 }}
                  onClick={() => onSelect(entry.prompt)}
                  className="w-full text-left px-3 py-2.5 border-b border-white/[0.04] hover:bg-white/[0.04] transition-colors group"
                >
                  <div className="text-white/60 text-xs font-medium truncate group-hover:text-white/80 transition-colors">
                    {entry.title}
                  </div>
                  <div className="text-white/25 text-[10px] truncate mt-0.5">
                    {entry.prompt}
                  </div>
                  <div className="text-white/15 text-[9px] mt-1">
                    {timeAgo(entry.timestamp)}
                  </div>
                </motion.button>
              ))}
            </AnimatePresence>
          </div>
        </>
      )}
    </div>
  );
}
