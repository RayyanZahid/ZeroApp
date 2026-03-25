"use client";

import { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";

const PLACEHOLDERS = [
  "timer...",
  "piano...",
  "draw something...",
  "snake game...",
  "todo list...",
  "breathing exercise...",
  "calculator...",
  "resize...",
];

export default function CommandBar({
  position,
  contextChips = [],
  chainSource,
  isLoading,
  onSubmit,
  onClose,
  initialKey,
}: {
  position: { x: number; y: number };
  contextChips?: string[];
  chainSource?: string;
  isLoading: boolean;
  onSubmit: (prompt: string) => void;
  onClose: () => void;
  initialKey?: string;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [input, setInput] = useState(initialKey || "");
  const [placeholderIdx, setPlaceholderIdx] = useState(0);

  useEffect(() => {
    requestAnimationFrame(() => inputRef.current?.focus());
  }, []);

  useEffect(() => {
    const iv = setInterval(() => setPlaceholderIdx((i) => (i + 1) % PLACEHOLDERS.length), 2500);
    return () => clearInterval(iv);
  }, []);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) onClose();
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [onClose]);

  const barWidth = chainSource ? 420 : 380;
  const barHeight = 56;
  const vw = typeof window !== "undefined" ? window.innerWidth : 1200;
  const vh = typeof window !== "undefined" ? window.innerHeight : 800;
  const x = Math.min(Math.max(position.x - barWidth / 2, 16), vw - barWidth - 16);
  const y = Math.min(Math.max(position.y - barHeight / 2, 16), vh - barHeight - 16);

  return (
    <motion.div
      ref={containerRef}
      className="fixed z-[10000]"
      style={{ left: x, top: y }}
      initial={{ opacity: 0, scale: 0.92, y: 6 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.92, y: 6 }}
      transition={{ duration: 0.15, ease: "easeOut" }}
    >
      {/* Chain source label above bar */}
      {chainSource && (
        <div className="mb-1.5 flex items-center gap-1.5">
          <div className="w-2 h-2 rounded-full bg-indigo-500" />
          <span className="text-[10px] text-indigo-400/70 font-medium">
            from {chainSource}
          </span>
          <svg width="12" height="8" viewBox="0 0 12 8" className="text-indigo-500/40">
            <path d="M0 4h8M6 1l3 3-3 3" fill="none" stroke="currentColor" strokeWidth="1.5" />
          </svg>
        </div>
      )}

      <div
        className={`flex items-center gap-3 px-4 py-3 rounded-2xl border
                    bg-[#111]/90 backdrop-blur-xl
                    ${chainSource
                      ? "border-indigo-500/25 shadow-[0_8px_60px_rgba(0,0,0,0.8),0_0_0_1px_rgba(99,102,241,0.3)]"
                      : "border-white/[0.08] shadow-[0_8px_60px_rgba(0,0,0,0.8),0_0_0_1px_rgba(99,102,241,0.15)]"
                    }`}
        style={{ width: barWidth }}
      >
        {isLoading ? (
          <div className="w-5 h-5 flex-shrink-0">
            <div className="w-5 h-5 border-2 border-indigo-500/40 border-t-indigo-400 rounded-full animate-spin" />
          </div>
        ) : (
          <div className="w-5 h-5 flex-shrink-0 flex items-center justify-center text-white/20 text-sm">
            {chainSource ? "→" : "/"}
          </div>
        )}

        <input
          ref={inputRef}
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={chainSource ? `chain to...` : PLACEHOLDERS[placeholderIdx]}
          disabled={isLoading}
          className="flex-1 bg-transparent text-white text-[15px] font-light outline-none
                     placeholder:text-white/20 disabled:opacity-50 caret-indigo-400"
          onKeyDown={(e) => {
            if (e.key === "Enter" && input.trim()) {
              onSubmit(input.trim());
              setInput("");
            }
            if (e.key === "Escape") onClose();
          }}
        />

        {contextChips.length > 0 && (
          <div className="flex gap-1">
            {contextChips.map((chip) => (
              <span key={chip} className="text-[9px] px-1.5 py-0.5 rounded-full bg-indigo-500/15 text-indigo-400/60 border border-indigo-500/20">
                {chip}
              </span>
            ))}
          </div>
        )}
      </div>
    </motion.div>
  );
}
