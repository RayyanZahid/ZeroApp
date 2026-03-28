"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";

interface EncliviaDockProps {
  activeView: string | null;
  pendingCount: number;
  onSelectView: (view: string) => void;
  onStartSession: () => void;
}

// ─── Inline SVG Icons ─────────────────────────────────
function HomeIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round">
      <path d="M3 10L10 3l7 7" />
      <path d="M5 9v7a1 1 0 001 1h3v-4h2v4h3a1 1 0 001-1V9" />
    </svg>
  );
}

function VaultIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round">
      <path d="M10 2L3 6v5c0 4.4 3 7.5 7 8.5 4-1 7-4.1 7-8.5V6l-7-4z" />
      <path d="M10 9v3" />
      <circle cx="10" cy="8" r="0.5" fill="currentColor" />
    </svg>
  );
}

function MojoIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round">
      <ellipse cx="10" cy="14" rx="7" ry="2.5" />
      <ellipse cx="10" cy="10" rx="7" ry="2.5" />
      <ellipse cx="10" cy="6" rx="7" ry="2.5" />
    </svg>
  );
}

function ReviewIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="10" cy="10" r="7.5" />
      <path d="M7 10l2 2 4-4" />
    </svg>
  );
}

function HistoryIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="10" cy="10" r="7.5" />
      <path d="M10 6v4l2.5 2.5" />
    </svg>
  );
}

function SessionIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round">
      <path d="M4 4h12a1 1 0 011 1v8a1 1 0 01-1 1H7l-3 3V5a1 1 0 011-1z" />
      <path d="M10 7v4M8 9h4" />
    </svg>
  );
}

const DOCK_ITEMS: { key: string; label: string; Icon: React.FC }[] = [
  { key: "home", label: "Home", Icon: HomeIcon },
  { key: "vault", label: "Vault", Icon: VaultIcon },
  { key: "state", label: "Mocho", Icon: MojoIcon },
  { key: "review", label: "Review", Icon: ReviewIcon },
  { key: "history", label: "History", Icon: HistoryIcon },
];

export default function EncliviaDock({ activeView, pendingCount, onSelectView, onStartSession }: EncliviaDockProps) {
  const [hoveredItem, setHoveredItem] = useState<string | null>(null);

  return (
    <motion.div
      className="fixed bottom-6 left-0 right-0 mx-auto w-fit z-[9998] flex items-center gap-1 rounded-2xl px-3 py-2.5 dock-edge-highlight"
      style={{
        background: "rgba(255,255,255,0.04)",
        backdropFilter: "blur(20px)",
        WebkitBackdropFilter: "blur(20px)",
        border: "1px solid rgba(255,255,255,0.08)",
        boxShadow: "inset 0 1px 0 rgba(255,255,255,0.06), inset 0 -1px 0 rgba(255,255,255,0.02), 0 8px 32px rgba(0,0,0,0.4)",
      }}
      initial={{ opacity: 0, y: 30 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6, ease: "easeOut", delay: 0.4 }}
    >
      {DOCK_ITEMS.map(({ key, label, Icon }) => {
        const isActive = activeView === key;
        const isHovered = hoveredItem === key;
        return (
          <button
            key={key}
            onClick={() => onSelectView(key)}
            onMouseEnter={() => setHoveredItem(key)}
            onMouseLeave={() => setHoveredItem(null)}
            className="relative flex flex-col items-center gap-1 outline-none"
          >
            {/* Tooltip */}
            <AnimatePresence>
              {isHovered && (
                <motion.div
                  className="absolute bottom-full mb-2 px-2.5 py-1 rounded-lg text-[11px] text-white/80 whitespace-nowrap pointer-events-none"
                  style={{
                    backdropFilter: "blur(12px)",
                    WebkitBackdropFilter: "blur(12px)",
                    background: "rgba(255,255,255,0.08)",
                    border: "1px solid rgba(255,255,255,0.1)",
                  }}
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 4 }}
                  transition={{ duration: 0.15 }}
                >
                  {label}
                </motion.div>
              )}
            </AnimatePresence>

            <div
              className={[
                "w-14 h-14 flex items-center justify-center rounded-xl transition-all duration-200 ease-out",
                isActive
                  ? "bg-indigo-500/15 text-indigo-400 shadow-[0_0_12px_rgba(99,102,241,0.2)]"
                  : "bg-white/[0.06] text-white/40",
                isHovered && !isActive && "bg-white/[0.10] text-white/80",
                isHovered && isActive && "bg-indigo-500/15 text-indigo-400",
              ].filter(Boolean).join(" ")}
              style={{
                transform: isHovered ? "scale(1.08) translateY(-2px)" : "scale(1) translateY(0)",
                transition: "transform 200ms ease-out, background 200ms ease-out, color 200ms ease-out",
              }}
            >
              <Icon />
              {/* Pending badge for review */}
              {key === "review" && pendingCount > 0 && (
                <span className="w-2 h-2 rounded-full bg-red-500 absolute top-1 right-1" />
              )}
            </div>
            <span className={`text-[10px] leading-none transition-colors duration-200 ${
              isActive ? "text-white/50" : isHovered ? "text-white/40" : "text-white/20"
            }`}>
              {label}
            </span>
          </button>
        );
      })}

      {/* Separator */}
      <div className="w-px h-10 bg-white/[0.08] mx-2 self-center" />

      {/* New Session */}
      <button
        onClick={onStartSession}
        onMouseEnter={() => setHoveredItem("session")}
        onMouseLeave={() => setHoveredItem(null)}
        className="relative flex flex-col items-center gap-1 outline-none"
      >
        {/* Tooltip */}
        <AnimatePresence>
          {hoveredItem === "session" && (
            <motion.div
              className="absolute bottom-full mb-2 px-2.5 py-1 rounded-lg text-[11px] text-white/80 whitespace-nowrap pointer-events-none"
              style={{
                backdropFilter: "blur(12px)",
                WebkitBackdropFilter: "blur(12px)",
                background: "rgba(255,255,255,0.08)",
                border: "1px solid rgba(255,255,255,0.1)",
              }}
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 4 }}
              transition={{ duration: 0.15 }}
            >
              Session
            </motion.div>
          )}
        </AnimatePresence>

        <div
          className={[
            "w-14 h-14 flex items-center justify-center rounded-xl transition-all duration-200 ease-out",
            "bg-white/[0.06] text-white/40",
            hoveredItem === "session" && "bg-white/[0.10] text-white/80",
          ].filter(Boolean).join(" ")}
          style={{
            transform: hoveredItem === "session" ? "scale(1.08) translateY(-2px)" : "scale(1) translateY(0)",
            transition: "transform 200ms ease-out, background 200ms ease-out, color 200ms ease-out",
          }}
        >
          <SessionIcon />
        </div>
        <span className={`text-[10px] leading-none transition-colors duration-200 ${
          hoveredItem === "session" ? "text-white/40" : "text-white/20"
        }`}>
          Session
        </span>
      </button>
    </motion.div>
  );
}
