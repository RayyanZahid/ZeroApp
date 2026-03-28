"use client";

import { useState, useEffect, useRef } from "react";
import { motion } from "framer-motion";

const PLACEHOLDERS = [
  "a 5 minute timer...",
  "draw something...",
  "piano...",
  "QR code for my website...",
  "todo list...",
  "roll a dice...",
  "breathing exercise...",
  "pie chart of my expenses...",
];

export default function Surface({
  onSubmit,
  isLoading,
  contextChips = [],
}: {
  onSubmit: (prompt: string) => void;
  isLoading: boolean;
  contextChips?: string[];
}) {
  const [input, setInput] = useState("");
  const [placeholderIndex, setPlaceholderIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    inputRef.current?.focus();
    const interval = setInterval(() => {
      setPlaceholderIndex((i) => (i + 1) % PLACEHOLDERS.length);
    }, 3000);
    return () => clearInterval(interval);
  }, []);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && input.trim() && !isLoading) {
      onSubmit(input.trim());
    }
  };

  return (
    <motion.div
      className="flex flex-col items-center gap-8 w-full max-w-4xl px-6"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -20, scale: 0.95 }}
      transition={{ duration: 0.4, ease: "easeOut" }}
    >
      <motion.h1
        className="text-5xl font-extralight tracking-tight text-white/90"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.1 }}
      >
        zero
      </motion.h1>

      <motion.p
        className="text-white/30 text-sm font-light -mt-4"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.2 }}
      >
        what do you need?
      </motion.p>

      {/* Context chips — show what data is flowing */}
      {contextChips.length > 0 && (
        <motion.div
          className="flex gap-2 -mt-4"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
        >
          <span className="text-white/20 text-xs">carrying:</span>
          {contextChips.map((chip) => (
            <span
              key={chip}
              className="text-[11px] px-2.5 py-0.5 rounded-full bg-indigo-500/15 text-indigo-400/60 border border-indigo-500/20"
            >
              {chip}
            </span>
          ))}
        </motion.div>
      )}

      <div className="w-full relative">
        <input
          ref={inputRef}
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          disabled={isLoading}
          placeholder={PLACEHOLDERS[placeholderIndex]}
          className="w-full bg-transparent border-b border-white/20 focus:border-indigo-500
                     text-white text-2xl font-light py-4 px-2 outline-none transition-all duration-300
                     placeholder:text-white/15 disabled:opacity-50"
        />
        {isLoading && (
          <div className="absolute bottom-0 left-0 w-full h-[2px] animate-shimmer bg-gradient-to-r from-transparent via-indigo-500 to-transparent bg-[length:200%_100%]" />
        )}
      </div>

      {isLoading && (
        <motion.p
          className="text-indigo-400/60 text-sm font-light"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.3 }}
        >
          materializing...
        </motion.p>
      )}
    </motion.div>
  );
}
