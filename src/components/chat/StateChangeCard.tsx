"use client";

import { useState } from "react";
import type { StateChange } from "@/lib/mojo";
import { reviewChange } from "@/lib/mojo";

const typeBadgeStyles: Record<
  StateChange["type"],
  { bg: string; text: string; border: string }
> = {
  added: {
    bg: "rgba(16,185,129,0.10)",
    text: "rgb(52,211,153)",
    border: "rgba(16,185,129,0.20)",
  },
  updated: {
    bg: "rgba(245,158,11,0.10)",
    text: "rgb(251,191,36)",
    border: "rgba(245,158,11,0.20)",
  },
  removed: {
    bg: "rgba(239,68,68,0.10)",
    text: "rgb(248,113,113)",
    border: "rgba(239,68,68,0.20)",
  },
};

interface StateChangeCardProps {
  change: StateChange;
  onStatusChange?: (id: string, accepted: boolean) => void;
}

export default function StateChangeCard({
  change,
  onStatusChange,
}: StateChangeCardProps) {
  const [status, setStatus] = useState<"pending" | "accepted" | "rejected">(
    change.accepted === true
      ? "accepted"
      : change.accepted === false
        ? "rejected"
        : "pending",
  );
  const [loading, setLoading] = useState(false);

  const badge = typeBadgeStyles[change.type];

  async function handleReview(accepted: boolean) {
    setLoading(true);
    try {
      await reviewChange(change.id, accepted);
      setStatus(accepted ? "accepted" : "rejected");
      onStatusChange?.(change.id, accepted);
    } catch {
      // API error — keep buttons visible so user can retry
    } finally {
      setLoading(false);
    }
  }

  return (
    <div
      className="rounded-xl px-3 py-2"
      style={{
        background:
          status === "rejected"
            ? "rgba(255,255,255,0.02)"
            : "rgba(255,255,255,0.03)",
        border: "1px solid rgba(255,255,255,0.06)",
        opacity: status === "rejected" ? 0.5 : 1,
      }}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-0.5">
            <span
              className="inline-flex items-center rounded-full px-1.5 py-0.5 text-[10px] font-medium leading-none"
              style={{
                background: badge.bg,
                color: badge.text,
                border: `1px solid ${badge.border}`,
              }}
            >
              {change.type}
            </span>
            <span
              className="text-sm font-medium truncate"
              style={{
                color: "rgba(255,255,255,0.80)",
                textDecoration:
                  status === "rejected" ? "line-through" : "none",
              }}
            >
              {change.entryTitle}
            </span>
          </div>
          {change.description && (
            <p
              className="text-xs leading-relaxed mt-0.5"
              style={{ color: "rgba(255,255,255,0.50)" }}
            >
              {change.description}
            </p>
          )}
        </div>

        <div className="flex items-center gap-1 shrink-0 mt-0.5">
          {status === "accepted" && (
            <svg
              width="14"
              height="14"
              viewBox="0 0 16 16"
              fill="none"
              style={{ color: "rgb(52,211,153)" }}
            >
              <path
                d="M3.5 8.5L6.5 11.5L12.5 4.5"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          )}
          {status === "pending" && (
            <>
              <button
                onClick={() => handleReview(true)}
                disabled={loading}
                className="rounded-lg px-2 py-1 text-[11px] font-medium transition-all cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                style={{
                  background: "rgba(99,102,241,0.15)",
                  color: "rgb(129,140,248)",
                  border: "1px solid rgba(99,102,241,0.20)",
                }}
              >
                {loading ? "..." : "Accept"}
              </button>
              <button
                onClick={() => handleReview(false)}
                disabled={loading}
                className="rounded-lg px-2 py-1 text-[11px] font-medium transition-all cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                style={{
                  background: "rgba(255,255,255,0.04)",
                  color: "rgba(255,255,255,0.40)",
                  border: "1px solid rgba(255,255,255,0.08)",
                }}
              >
                Reject
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
