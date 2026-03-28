"use client";

/** Props for the visualization mode toggle between treemap and sunburst views. */
export interface ContextVizToggleProps {
  mode: "treemap" | "sunburst";
  onChange: (mode: "treemap" | "sunburst") => void;
}

export default function ContextVizToggle({ mode, onChange }: ContextVizToggleProps) {
  return (
    <div
      className="inline-flex items-center gap-0.5 rounded-lg p-0.5"
      style={{
        background: "rgba(255,255,255,0.06)",
        border: "1px solid rgba(255,255,255,0.07)",
      }}
    >
      <button
        onClick={() => onChange("treemap")}
        aria-label="Treemap view"
        className={`p-1.5 rounded-md transition-all ${
          mode === "treemap"
            ? "bg-white/[0.1] text-white/80"
            : "text-white/30 hover:text-white/50"
        }`}
      >
        {/* Grid/squares icon */}
        <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor">
          <rect x="1" y="1" width="6" height="6" rx="1" />
          <rect x="9" y="1" width="6" height="6" rx="1" />
          <rect x="1" y="9" width="6" height="6" rx="1" />
          <rect x="9" y="9" width="6" height="6" rx="1" />
        </svg>
      </button>
      <button
        onClick={() => onChange("sunburst")}
        aria-label="Sunburst view"
        className={`p-1.5 rounded-md transition-all ${
          mode === "sunburst"
            ? "bg-white/[0.1] text-white/80"
            : "text-white/30 hover:text-white/50"
        }`}
      >
        {/* Radial/pie icon */}
        <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor">
          <path d="M8 1a7 7 0 0 1 7 7h-3.5a3.5 3.5 0 0 0-3.5-3.5V1z" />
          <path d="M8 1a7 7 0 0 0-7 7h3.5A3.5 3.5 0 0 1 8 4.5V1z" opacity="0.6" />
          <path d="M1 8a7 7 0 0 0 7 7v-3.5A3.5 3.5 0 0 1 4.5 8H1z" opacity="0.4" />
          <path d="M15 8a7 7 0 0 1-7 7v-3.5A3.5 3.5 0 0 0 11.5 8H15z" opacity="0.4" />
        </svg>
      </button>
    </div>
  );
}
