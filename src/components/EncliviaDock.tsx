"use client";

import { motion } from "framer-motion";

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
  { key: "state", label: "Mojo", Icon: MojoIcon },
  { key: "review", label: "Review", Icon: ReviewIcon },
  { key: "history", label: "History", Icon: HistoryIcon },
];

export default function EncliviaDock({ activeView, pendingCount, onSelectView, onStartSession }: EncliviaDockProps) {
  return (
    <motion.div
      className="fixed bottom-6 left-0 right-0 mx-auto w-fit z-[9998] flex items-center gap-1 rounded-2xl px-4 py-3"
      style={{
        background: "rgba(255,255,255,0.06)",
        backdropFilter: "blur(40px)",
        WebkitBackdropFilter: "blur(40px)",
        border: "1px solid rgba(255,255,255,0.08)",
        boxShadow: "0 8px 32px rgba(0,0,0,0.4), inset 0 1px 0 rgba(255,255,255,0.06)",
      }}
      initial={{ opacity: 0, y: 30 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6, ease: "easeOut", delay: 0.4 }}
    >
      {DOCK_ITEMS.map(({ key, label, Icon }) => {
        const isActive = activeView === key;
        return (
          <button
            key={key}
            onClick={() => onSelectView(key)}
            className="relative flex flex-col items-center gap-1 group outline-none"
          >
            <div
              className={`w-12 h-12 flex items-center justify-center rounded-xl transition-all duration-200 ${
                isActive
                  ? "bg-white/[0.12] text-white/90 shadow-[0_0_12px_rgba(99,102,241,0.25)]"
                  : "text-white/40 hover:text-white/70 hover:bg-white/[0.06]"
              }`}
              style={{
                transform: "scale(1)",
                transition: "transform 200ms ease, background 200ms ease, color 200ms ease",
              }}
              onMouseEnter={(e) => { (e.currentTarget as HTMLElement).style.transform = "scale(1.15)"; }}
              onMouseLeave={(e) => { (e.currentTarget as HTMLElement).style.transform = "scale(1)"; }}
            >
              <Icon />
              {/* Pending badge for review */}
              {key === "review" && pendingCount > 0 && (
                <span className="absolute top-0.5 right-0.5 flex items-center justify-center min-w-[16px] h-4 px-1 rounded-full bg-red-500 text-white text-[9px] font-bold leading-none">
                  {pendingCount}
                </span>
              )}
            </div>
            <span className={`text-[10px] leading-none transition-colors duration-200 ${
              isActive ? "text-white/50" : "text-white/20 group-hover:text-white/40"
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
        className="relative flex flex-col items-center gap-1 group outline-none"
      >
        <div
          className="w-12 h-12 flex items-center justify-center rounded-xl text-indigo-400/70 hover:text-indigo-300 hover:bg-indigo-500/[0.1] transition-all duration-200"
          style={{ transform: "scale(1)", transition: "transform 200ms ease, background 200ms ease, color 200ms ease" }}
          onMouseEnter={(e) => { (e.currentTarget as HTMLElement).style.transform = "scale(1.15)"; }}
          onMouseLeave={(e) => { (e.currentTarget as HTMLElement).style.transform = "scale(1)"; }}
        >
          <SessionIcon />
        </div>
        <span className="text-[10px] leading-none text-white/20 group-hover:text-white/40 transition-colors duration-200">
          Session
        </span>
      </button>
    </motion.div>
  );
}
