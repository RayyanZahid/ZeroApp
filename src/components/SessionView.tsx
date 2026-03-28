"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import ContextSidebar from "./ContextSidebar";
import { reviewChange } from "@/lib/mojo";
import type { ContextUsed, StateChange as ServerStateChange } from "@/lib/mojo";

interface Message {
  id: string;
  role: "user" | "assistant";
  content: string;
  proposedChanges?: ProposedChange[];
}

interface ProposedChange {
  id: string;
  dbId?: string; // backend state_changes row ID, set after [CHANGES] SSE event
  entryTitle: string;
  type: string;
  description: string;
  status: "pending" | "accepted" | "rejected";
}

interface SessionViewProps {
  sessionId: string;
  onBack: () => void;
  onCommit: () => void;
  contextUsed: ContextUsed | null;
}

// ─── Glass Effect ────────────────────────────────────
function Glass({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={`relative overflow-hidden rounded-2xl ${className}`}
      style={{
        background: "rgba(255,255,255,0.04)",
        backdropFilter: "blur(24px)", WebkitBackdropFilter: "blur(24px)",
        border: "1px solid rgba(255,255,255,0.07)",
        boxShadow: "0 4px 32px rgba(0,0,0,0.4), inset 0 1px 0 rgba(255,255,255,0.05)",
      }}>
      <div className="absolute top-0 left-4 right-4 h-px"
        style={{ background: "linear-gradient(90deg, transparent, rgba(255,255,255,0.12), transparent)" }} />
      {children}
    </div>
  );
}

// ─── Proposed Change Card ────────────────────────────
function ChangeCard({
  change,
  onAccept,
  onReject,
}: {
  change: ProposedChange;
  onAccept: () => void;
  onReject: () => void;
}) {
  const typeColor =
    change.type === "added" ? "text-emerald-400" :
    change.type === "updated" ? "text-amber-400" :
    change.type === "removed" ? "text-red-400" : "text-zinc-400";

  return (
    <motion.div
      initial={{ opacity: 0, y: 4 }}
      animate={{ opacity: 1, y: 0 }}
      className="mt-2 rounded-xl px-3 py-2"
      style={{
        background: "rgba(255,255,255,0.03)",
        border: "1px solid rgba(255,255,255,0.06)",
      }}
    >
      <div className="flex items-center gap-2 mb-1">
        <span className={`text-[10px] font-semibold uppercase tracking-wider ${typeColor}`}>
          {change.type}
        </span>
        <span className="text-xs text-white/70 font-medium">{change.entryTitle}</span>
      </div>
      <p className="text-[11px] text-white/50 mb-2">{change.description}</p>
      {change.status === "pending" ? (
        <div className="flex gap-2">
          <button
            onClick={onAccept}
            className="px-2.5 py-0.5 rounded-md text-[10px] font-medium bg-emerald-500/15 text-emerald-400 border border-emerald-500/20 hover:bg-emerald-500/25 transition-colors cursor-pointer"
          >
            Accept
          </button>
          <button
            onClick={onReject}
            className="px-2.5 py-0.5 rounded-md text-[10px] font-medium bg-red-500/15 text-red-400 border border-red-500/20 hover:bg-red-500/25 transition-colors cursor-pointer"
          >
            Reject
          </button>
        </div>
      ) : (
        <span className={`text-[10px] font-medium ${change.status === "accepted" ? "text-emerald-400/60" : "text-red-400/60"}`}>
          {change.status === "accepted" ? "Accepted" : "Rejected"}
        </span>
      )}
    </motion.div>
  );
}

// ─── Streaming Indicator ─────────────────────────────
function StreamingIndicator() {
  return (
    <div className="flex items-center gap-2 px-4 py-2">
      <motion.div
        className="w-2 h-2 rounded-full bg-indigo-400"
        animate={{ opacity: [0.3, 1, 0.3], scale: [0.85, 1.1, 0.85] }}
        transition={{ duration: 1.4, repeat: Infinity, ease: "easeInOut" }}
      />
      <span className="text-xs text-white/30">thinking...</span>
    </div>
  );
}

// ─── Parse proposed changes from assistant content ───
function parseProposedChanges(content: string): { cleanContent: string; changes: ProposedChange[] } {
  const changes: ProposedChange[] = [];
  const regex = /```state-changes\n([\s\S]*?)```/g;
  let match;

  while ((match = regex.exec(content)) !== null) {
    try {
      const parsed = JSON.parse(match[1]);
      const items = Array.isArray(parsed) ? parsed : [parsed];
      for (const item of items) {
        changes.push({
          id: crypto.randomUUID(),
          entryTitle: item.entryTitle || item.title || "Unknown",
          type: item.type || "updated",
          description: item.description || "",
          status: "pending",
        });
      }
    } catch {
      // Not valid JSON, skip
    }
  }

  const cleanContent = content.replace(/```state-changes\n[\s\S]*?```/g, "").trim();
  return { cleanContent, changes };
}

// ─── Main Component ──────────────────────────────────
export default function SessionView({ sessionId, onBack, onCommit, contextUsed }: SessionViewProps) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [streaming, setStreaming] = useState(false);
  const [committing, setCommitting] = useState(false);
  const [sidebarVisible, setSidebarVisible] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Auto-scroll to bottom on new messages
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, streaming]);

  // Focus input on mount
  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  const sendMessage = useCallback(async (content: string) => {
    if (!content.trim() || streaming) return;

    setStreaming(true);
    setInput("");

    const userMsg: Message = { role: "user", content: content.trim(), id: crypto.randomUUID() };
    setMessages(prev => [...prev, userMsg]);

    try {
      const res = await fetch(`/api/mojo/sessions/${sessionId}/messages`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: content.trim() }),
      });

      if (!res.ok || !res.body) {
        throw new Error("Failed to send message");
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let fullResponse = "";
      let changeDbIds: string[] = [];

      const assistantId = crypto.randomUUID();
      setMessages(prev => [...prev, { role: "assistant", content: "", id: assistantId }]);

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        const text = decoder.decode(value, { stream: true });
        const lines = text.split("\n");
        for (const line of lines) {
          if (line.startsWith("data: ")) {
            const data = line.slice(6);
            if (data === "[DONE]") break;
            if (data.startsWith("[CHANGES]")) {
              try {
                const payload = JSON.parse(data.slice("[CHANGES]".length));
                changeDbIds = payload.ids || [];
              } catch {
                // malformed CHANGES payload, ignore
              }
              continue;
            }
            fullResponse += data;
            setMessages(prev =>
              prev.map(m => m.id === assistantId ? { ...m, content: fullResponse } : m)
            );
          }
        }
      }

      // Parse proposed changes from the final response
      const { cleanContent, changes } = parseProposedChanges(fullResponse);
      if (changes.length > 0) {
        // Map DB IDs to local ProposedChange objects by index (1:1 correspondence)
        for (let i = 0; i < changes.length && i < changeDbIds.length; i++) {
          changes[i].dbId = changeDbIds[i];
        }
        setMessages(prev =>
          prev.map(m =>
            m.id === assistantId
              ? { ...m, content: cleanContent, proposedChanges: changes }
              : m
          )
        );
      }

      // If we have DB IDs, fetch real server-side change objects for accurate status
      if (changeDbIds.length > 0) {
        try {
          const changesRes = await fetch("/api/mojo/changes");
          if (changesRes.ok) {
            const allChanges: ServerStateChange[] = await changesRes.json();
            const relevantMap = new Map(
              allChanges.filter(c => changeDbIds.includes(c.id)).map(c => [c.id, c])
            );
            setMessages(prev =>
              prev.map(m => {
                if (m.id !== assistantId || !m.proposedChanges) return m;
                return {
                  ...m,
                  proposedChanges: m.proposedChanges.map(pc => {
                    if (!pc.dbId) return pc;
                    const server = relevantMap.get(pc.dbId);
                    if (!server) return pc;
                    return {
                      ...pc,
                      entryTitle: server.entryTitle,
                      type: server.type,
                      description: server.description,
                      status: server.accepted === true ? "accepted" as const
                        : server.accepted === false ? "rejected" as const
                        : "pending" as const,
                    };
                  }),
                };
              })
            );
          }
        } catch {
          // Non-critical: local-parsed changes remain as fallback
        }
      }
    } catch (err) {
      const errorId = crypto.randomUUID();
      setMessages(prev => [...prev, {
        role: "assistant",
        content: `Something went wrong: ${err instanceof Error ? err.message : "Unknown error"}. Please try again.`,
        id: errorId,
      }]);
    } finally {
      setStreaming(false);
      inputRef.current?.focus();
    }
  }, [sessionId, streaming]);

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

  const handleChangeStatus = useCallback((messageId: string, changeId: string, status: "accepted" | "rejected") => {
    // Update local state immediately
    setMessages(prev =>
      prev.map(m => {
        if (m.id !== messageId || !m.proposedChanges) return m;
        return {
          ...m,
          proposedChanges: m.proposedChanges.map(c =>
            c.id === changeId ? { ...c, status } : c
          ),
        };
      })
    );

    // Find the change and call the backend if it has a DB ID
    setMessages(prev => {
      const msg = prev.find(m => m.id === messageId);
      const change = msg?.proposedChanges?.find(c => c.id === changeId);
      if (change?.dbId) {
        reviewChange(change.dbId, status === "accepted").catch(err =>
          console.error("Failed to review change:", err)
        );
      }
      return prev; // no mutation — just using setMessages to read current state
    });
  }, []);

  const hasPendingChanges = messages.some(m =>
    m.proposedChanges?.some(c => c.status !== "pending")
  );

  const handleKeyDown = useCallback((e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage(input);
    }
  }, [input, sendMessage]);

  return (
    <div className="flex h-full w-full">
      {/* Main session area */}
      <div className="flex flex-col flex-1 min-w-0">
        {/* ─── Header ─────────────────────────────────── */}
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
            {/* Context sidebar toggle */}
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

            {/* Commit button */}
            <button
              onClick={handleCommit}
              disabled={committing || !hasPendingChanges}
              className={`px-3.5 py-1.5 rounded-lg text-[11px] font-medium transition-all cursor-pointer ${
                hasPendingChanges
                  ? "bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 hover:bg-indigo-500/30"
                  : "bg-white/3 text-white/20 border border-white/5 cursor-not-allowed"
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
          </div>
        </div>

        {/* ─── Message List ───────────────────────────── */}
        <div
          ref={scrollRef}
          className="flex-1 overflow-y-auto px-5 py-4 space-y-4"
          style={{ scrollbarWidth: "thin", scrollbarColor: "rgba(255,255,255,0.08) transparent" }}
        >
          {messages.length === 0 && !streaming && (
            <div className="flex flex-col items-center justify-center h-full text-center">
              <div className="w-10 h-10 rounded-xl flex items-center justify-center mb-3"
                style={{ background: "rgba(99,102,241,0.1)", border: "1px solid rgba(99,102,241,0.15)" }}
              >
                <svg width="18" height="18" viewBox="0 0 16 16" fill="none">
                  <path d="M8 2C4.69 2 2 4.24 2 7c0 1.52.82 2.87 2.1 3.73-.06.72-.35 1.4-.78 1.97a.25.25 0 00.22.38c1.2-.04 2.3-.5 3.12-1.22.43.08.88.14 1.34.14 3.31 0 6-2.24 6-5s-2.69-5-6-5z"
                    stroke="rgba(99,102,241,0.5)" strokeWidth="1.2" fill="none" />
                </svg>
              </div>
              <p className="text-sm text-white/30">Start a conversation</p>
              <p className="text-[11px] text-white/15 mt-1">
                Your context has been loaded. Ask anything.
              </p>
            </div>
          )}

          <AnimatePresence mode="popLayout">
            {messages.map(msg => (
              <motion.div
                key={msg.id}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.2 }}
                className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}
              >
                <div className={`max-w-[80%] ${msg.role === "user" ? "ml-12" : "mr-12"}`}>
                  <Glass className={msg.role === "user" ? "!rounded-2xl !rounded-br-md" : "!rounded-2xl !rounded-bl-md"}>
                    <div
                      className="px-4 py-3"
                      style={msg.role === "user" ? {
                        background: "linear-gradient(135deg, rgba(99,102,241,0.12), rgba(99,102,241,0.04))",
                      } : undefined}
                    >
                      <pre className="text-[13px] leading-relaxed text-white/75 whitespace-pre-wrap font-sans">
                        {msg.content}
                      </pre>
                    </div>
                  </Glass>

                  {/* Proposed changes */}
                  {msg.proposedChanges && msg.proposedChanges.length > 0 && (
                    <div className="mt-2 space-y-1">
                      <span className="text-[10px] text-white/25 uppercase tracking-wider font-medium px-1">
                        Proposed changes
                      </span>
                      {msg.proposedChanges.map(change => (
                        <ChangeCard
                          key={change.id}
                          change={change}
                          onAccept={() => handleChangeStatus(msg.id, change.id, "accepted")}
                          onReject={() => handleChangeStatus(msg.id, change.id, "rejected")}
                        />
                      ))}
                    </div>
                  )}
                </div>
              </motion.div>
            ))}
          </AnimatePresence>

          {streaming && <StreamingIndicator />}
        </div>

        {/* ─── Input Bar ──────────────────────────────── */}
        <div className="shrink-0 px-5 pb-4 pt-2">
          <Glass className="!rounded-xl">
            <div className="flex items-center gap-3 px-4 py-3">
              <input
                ref={inputRef}
                type="text"
                value={input}
                onChange={e => setInput(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder={streaming ? "Waiting for response..." : "Type a message..."}
                disabled={streaming}
                className="flex-1 bg-transparent text-sm text-white/80 placeholder:text-white/20 outline-none disabled:opacity-40"
              />
              <button
                onClick={() => sendMessage(input)}
                disabled={!input.trim() || streaming}
                className={`flex items-center justify-center w-8 h-8 rounded-lg transition-all cursor-pointer ${
                  input.trim() && !streaming
                    ? "bg-indigo-500/20 text-indigo-400 hover:bg-indigo-500/30"
                    : "text-white/15 cursor-not-allowed"
                }`}
              >
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                  <path d="M2 8h12M8 2l6 6-6 6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </button>
            </div>
          </Glass>
        </div>
      </div>

      {/* ─── Context Sidebar ────────────────────────── */}
      <ContextSidebar
        context={contextUsed}
        visible={sidebarVisible}
        onClose={() => setSidebarVisible(false)}
      />
    </div>
  );
}
