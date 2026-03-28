"use client";

import { useReducer, useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import CommandBar from "@/components/CommandBar";
import ToolWindow from "@/components/ToolWindow";
import EmptyState from "@/components/EmptyState";
import EncliviaCockpit from "@/components/EncliviaCockpit";
import EncliviaDock from "@/components/EncliviaDock";
import Toast from "@/components/Toast";
import ConnectionLines from "@/components/ConnectionLines";
import { playMaterialize, playClose, playCommandOpen } from "@/lib/sounds";
import { localClassify } from "@/engine/local-classify";
import { skeletonRegistry } from "@/engine/skeletons";
import type { EmptyStateHandle } from "@/components/EmptyState";

// ─── Types ────────────────────────────────────────────
interface ZeroContext {
  imageData?: string;
  text?: string;
  url?: string;
  data?: unknown;
  [key: string]: unknown;
}

type ToolLifecycle = "loading" | "streaming" | "active" | "closing";

interface ToolInstance {
  id: string;
  prompt: string;
  title: string;
  toolType: string;
  html: string;
  lifecycle: ToolLifecycle;
  isStreaming: boolean;
  context: ZeroContext;
  position: { x: number; y: number };
  size: { width: number; height: number };
  zIndex: number;
  parentToolId?: string;
}

interface WorkspaceState {
  tools: Record<string, ToolInstance>;
  selectedToolId: string | null;
  commandBar: {
    isOpen: boolean;
    position: { x: number; y: number };
    isLoading: boolean;
    initialKey: string;
  };
  nextZIndex: number;
}

// ─── Actions ──────────────────────────────────────────
type Action =
  | { type: "SPAWN_TOOL"; tool: ToolInstance }
  | { type: "UPDATE_TOOL"; id: string; updates: Partial<ToolInstance> }
  | { type: "CLOSE_TOOL"; id: string }
  | { type: "REMOVE_TOOL"; id: string }
  | { type: "SELECT_TOOL"; id: string }
  | { type: "MOVE_TOOL"; id: string; position: { x: number; y: number } }
  | { type: "RESIZE_TOOL"; id: string; size: { width: number; height: number } }
  | { type: "OPEN_COMMAND_BAR"; position: { x: number; y: number }; initialKey: string }
  | { type: "CLOSE_COMMAND_BAR" }
  | { type: "SET_COMMAND_LOADING"; isLoading: boolean }
  | { type: "UPDATE_TOOL_CONTEXT"; id: string; data: Record<string, unknown> }
  | { type: "LAYOUT_ALL"; layout: Record<string, { position: { x: number; y: number }; size: { width: number; height: number } }> };

// ─── Reducer ──────────────────────────────────────────
function reducer(state: WorkspaceState, action: Action): WorkspaceState {
  switch (action.type) {
    case "SPAWN_TOOL":
      return {
        ...state,
        tools: { ...state.tools, [action.tool.id]: action.tool },
        // Only steal selection if nothing is currently selected (preserve chain source)
        selectedToolId: state.selectedToolId && state.tools[state.selectedToolId]?.lifecycle === "active"
          ? state.selectedToolId
          : action.tool.id,
        nextZIndex: state.nextZIndex + 1,
      };
    case "UPDATE_TOOL": {
      const tool = state.tools[action.id];
      if (!tool) return state;
      return { ...state, tools: { ...state.tools, [action.id]: { ...tool, ...action.updates } } };
    }
    case "CLOSE_TOOL": {
      const tool = state.tools[action.id];
      if (!tool) return state;
      return {
        ...state,
        tools: { ...state.tools, [action.id]: { ...tool, lifecycle: "closing" } },
        selectedToolId: state.selectedToolId === action.id ? null : state.selectedToolId,
      };
    }
    case "REMOVE_TOOL": {
      const { [action.id]: _, ...rest } = state.tools;
      return { ...state, tools: rest };
    }
    case "SELECT_TOOL": {
      if (!action.id) return { ...state, selectedToolId: null };
      const tool = state.tools[action.id];
      if (!tool) return { ...state, selectedToolId: null };
      return {
        ...state,
        selectedToolId: action.id,
        tools: { ...state.tools, [action.id]: { ...tool, zIndex: state.nextZIndex } },
        nextZIndex: state.nextZIndex + 1,
      };
    }
    case "MOVE_TOOL": {
      const tool = state.tools[action.id];
      if (!tool) return state;
      return { ...state, tools: { ...state.tools, [action.id]: { ...tool, position: action.position } } };
    }
    case "RESIZE_TOOL": {
      const tool = state.tools[action.id];
      if (!tool) return state;
      return { ...state, tools: { ...state.tools, [action.id]: { ...tool, size: action.size } } };
    }
    case "OPEN_COMMAND_BAR":
      return { ...state, commandBar: { isOpen: true, position: action.position, isLoading: false, initialKey: action.initialKey } };
    case "CLOSE_COMMAND_BAR":
      return { ...state, commandBar: { ...state.commandBar, isOpen: false, isLoading: false } };
    case "SET_COMMAND_LOADING":
      return { ...state, commandBar: { ...state.commandBar, isLoading: action.isLoading } };
    case "UPDATE_TOOL_CONTEXT": {
      const tool = state.tools[action.id];
      if (!tool) return state;
      return { ...state, tools: { ...state.tools, [action.id]: { ...tool, context: { ...tool.context, ...action.data } } } };
    }
    case "LAYOUT_ALL": {
      const updated = { ...state.tools };
      for (const [id, layout] of Object.entries(action.layout)) {
        if (updated[id]) {
          updated[id] = { ...updated[id], position: layout.position, size: layout.size };
        }
      }
      return { ...state, tools: updated };
    }
    default:
      return state;
  }
}

// ─── Auto-layout ─────────────────────────────────────
const GAP = 12;
const PAD = 32; // padding from screen edges
const BOTTOM_BAR = 56; // space for bottom toolbar
const MAX_TOOL_W = 800;
const MAX_TOOL_H = 700;

function computeLayout(toolIds: string[]): Record<string, { position: { x: number; y: number }; size: { width: number; height: number } }> {
  const vw = typeof window !== "undefined" ? window.innerWidth : 1200;
  const vh = typeof window !== "undefined" ? window.innerHeight : 800;
  const n = toolIds.length;
  if (n === 0) return {};

  const areaW = vw - PAD * 2;
  const areaH = vh - PAD - BOTTOM_BAR;

  // Determine grid: cols × rows that best fills the area
  const aspect = areaW / areaH;
  let cols = Math.round(Math.sqrt(n * aspect));
  let rows = Math.ceil(n / cols);
  if (cols < 1) cols = 1;
  if (rows < 1) rows = 1;
  while (cols * (rows - 1) >= n && rows > 1) rows--;
  while (cols > n) cols--;

  let cellW = (areaW - GAP * (cols - 1)) / cols;
  let cellH = (areaH - GAP * (rows - 1)) / rows;

  // Cap max size so tools feel like windows, not fullscreen
  cellW = Math.min(cellW, MAX_TOOL_W);
  cellH = Math.min(cellH, MAX_TOOL_H);

  // Center the grid in the available area
  const gridW = cellW * cols + GAP * (cols - 1);
  const gridH = cellH * rows + GAP * (rows - 1);
  const offsetX = PAD + (areaW - gridW) / 2;
  const offsetY = PAD + (areaH - gridH) / 2;

  const layout: Record<string, { position: { x: number; y: number }; size: { width: number; height: number } }> = {};
  toolIds.forEach((id, i) => {
    const col = i % cols;
    const row = Math.floor(i / cols);
    // If last row has fewer items, center them
    const itemsInRow = row < rows - 1 ? cols : n - (rows - 1) * cols;
    const rowW = cellW * itemsInRow + GAP * (itemsInRow - 1);
    const rowOffsetX = offsetX + (gridW - rowW) / 2;
    layout[id] = {
      position: {
        x: rowOffsetX + col * (cellW + GAP),
        y: offsetY + row * (cellH + GAP),
      },
      size: { width: Math.floor(cellW), height: Math.floor(cellH) },
    };
  });
  return layout;
}

// For spawning: compute where the new tool will go in the layout
function getNextPosition(tools: Record<string, ToolInstance>, _size: { width: number; height: number }) {
  const vw = typeof window !== "undefined" ? window.innerWidth : 1200;
  const vh = typeof window !== "undefined" ? window.innerHeight : 800;
  const entries = Object.values(tools).filter(t => t.lifecycle !== "closing");
  if (entries.length === 0) return { x: GAP, y: GAP };
  // Temporary position — will be corrected by layout
  return { x: vw / 2 - _size.width / 2, y: vh / 2 - _size.height / 2 };
}

function getToolSize(_toolType: string) {
  // Layout will override this, but provide a reasonable default
  return { width: 600, height: 450 };
}

const initialState: WorkspaceState = {
  tools: {},
  selectedToolId: null,
  commandBar: { isOpen: false, position: { x: 0, y: 0 }, isLoading: false, initialKey: "" },
  nextZIndex: 1,
};

let nextToolId = 0;
function genId() { return `tool-${++nextToolId}-${Date.now()}`; }

function makeEmbedHtml(url: string) {
  const proxyUrl = `/api/proxy?url=${encodeURIComponent(url)}`;
  // Navigate directly to proxy — no nested iframe, so Navigation API works cleanly
  return `<!DOCTYPE html><html><head><script>location.replace('${proxyUrl}');<\/script></head><body></body></html>`;
}

// ─── Component ────────────────────────────────────────
export default function Home() {
  const [state, dispatch] = useReducer(reducer, initialState);
  const [toast, setToast] = useState<string | null>(null);
  const [zoom, setZoom] = useState(1);
  const [showHelp, setShowHelp] = useState(false);
  const [showCache, setShowCache] = useState(false);
  const [cacheEntries, setCacheEntries] = useState<{ prompt: string; title: string; toolType: string; timestamp: number }[]>([]);
  const [activeEncliviaView, setActiveEncliviaView] = useState<string | null>(null);
  const [pendingCount, setPendingCount] = useState(0);
  const emptyStateRef = useRef<EmptyStateHandle>(null);
  const stateRef = useRef(state);
  stateRef.current = state;
  const mousePos = useRef({ x: 0, y: 0 });
  const abortControllers = useRef<Record<string, AbortController>>({});

  useEffect(() => { mousePos.current = { x: window.innerWidth / 2, y: window.innerHeight / 2 }; }, []);

  // Helper: materialize effect (sound + particle scatter)
  const materialize = useCallback((cx: number, cy: number) => {
    playMaterialize();
    emptyStateRef.current?.scatter(cx, cy);
  }, []);

  useEffect(() => {
    const handler = (e: MouseEvent) => { mousePos.current = { x: e.clientX, y: e.clientY }; };
    window.addEventListener("mousemove", handler);
    return () => window.removeEventListener("mousemove", handler);
  }, []);

  // ─── Auto-layout: reflow on tool count change or window resize ───
  const doLayout = useCallback(() => {
    const tools = stateRef.current.tools;
    const activeIds = Object.keys(tools).filter(id => tools[id].lifecycle !== "closing");
    if (activeIds.length === 0) return;
    const layout = computeLayout(activeIds);
    dispatch({ type: "LAYOUT_ALL", layout });
  }, []);

  const toolCount = Object.values(state.tools).filter(t => t.lifecycle !== "closing").length;
  const prevToolCount = useRef(0);
  useEffect(() => {
    if (toolCount !== prevToolCount.current) {
      prevToolCount.current = toolCount;
      // Small delay so spawn animation starts at center, then flows into position
      const t = setTimeout(doLayout, 50);
      return () => clearTimeout(t);
    }
  }, [toolCount, doLayout]);

  useEffect(() => {
    const handler = () => doLayout();
    window.addEventListener("resize", handler);
    return () => window.removeEventListener("resize", handler);
  }, [doLayout]);

  // ─── Scroll-to-zoom (Ctrl/Cmd + scroll) ───
  useEffect(() => {
    const handler = (e: WheelEvent) => {
      if (!e.ctrlKey && !e.metaKey) return;
      e.preventDefault();
      setZoom(z => Math.min(3, Math.max(0.2, z - e.deltaY * 0.002)));
    };
    window.addEventListener("wheel", handler, { passive: false });
    return () => window.removeEventListener("wheel", handler);
  }, []);

  // ─── Keyboard ───
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement).tagName;
      const inInput = tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT";

      if ((e.key === "Delete" || e.key === "Backspace") && !inInput && !state.commandBar.isOpen) {
        if (state.selectedToolId) { e.preventDefault(); handleClose(state.selectedToolId); }
        return;
      }
      if (e.key === "Escape") {
        if (state.commandBar.isOpen) dispatch({ type: "CLOSE_COMMAND_BAR" });
        else if (state.selectedToolId) dispatch({ type: "SELECT_TOOL", id: "" });
        return;
      }
      if (state.commandBar.isOpen || inInput) return;
      if (["Control", "Alt", "Shift", "Meta", "Tab", "CapsLock"].includes(e.key)) return;
      if (e.ctrlKey || e.metaKey || e.altKey) return;

      e.preventDefault();
      playCommandOpen();
      dispatch({ type: "OPEN_COMMAND_BAR", position: mousePos.current, initialKey: e.key.length === 1 ? e.key : "" });
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [state.commandBar.isOpen, state.selectedToolId]);

  // ─── Close tool ───
  const handleClose = useCallback((id: string) => {
    if (abortControllers.current[id]) { abortControllers.current[id].abort(); delete abortControllers.current[id]; }
    playClose();
    dispatch({ type: "CLOSE_TOOL", id });
    setTimeout(() => dispatch({ type: "REMOVE_TOOL", id }), 400);
  }, []);

  // ─── PostMessage (context, dissolve, AND forwarded keys from iframes) ───
  // Use refs to avoid stale closures
  const selectedRef = useRef(state.selectedToolId);
  const cmdOpenRef = useRef(state.commandBar.isOpen);
  selectedRef.current = state.selectedToolId;
  cmdOpenRef.current = state.commandBar.isOpen;

  useEffect(() => {
    const handler = (e: MessageEvent) => {
      if (!e.data) return;

      // Find which tool sent the message by checking iframe source
      let senderId: string | null = null;
      if (e.source) {
        for (const tool of Object.values(stateRef.current.tools)) {
          // Check all iframes to find the sender
          const iframes = document.querySelectorAll("iframe");
          for (const iframe of iframes) {
            if (iframe.contentWindow === e.source && iframe.title === tool.title) {
              senderId = tool.id;
              break;
            }
          }
          if (senderId) break;
        }
      }

      // Legacy string 'dissolve'
      if (e.data === "dissolve") {
        const id = senderId || selectedRef.current;
        if (id) handleClose(id);
        return;
      }

      if (typeof e.data !== "object") return;
      const tid = e.data.toolId || senderId;

      if (e.data.type === "dissolve") {
        const id = tid || selectedRef.current;
        if (id) handleClose(id);
      } else if (e.data.type === "context" && e.data.data) {
        const id = tid || selectedRef.current;
        if (id) dispatch({ type: "UPDATE_TOOL_CONTEXT", id, data: e.data.data });
      } else if (e.data.type === "key") {
        const key = e.data.key;
        if ((key === "Delete" || key === "Backspace") && !cmdOpenRef.current) {
          if (selectedRef.current) handleClose(selectedRef.current);
        } else if (key === "Escape") {
          if (cmdOpenRef.current) dispatch({ type: "CLOSE_COMMAND_BAR" });
          else if (selectedRef.current) dispatch({ type: "SELECT_TOOL", id: "" });
        } else if (!cmdOpenRef.current && key.length === 1) {
          playCommandOpen();
          dispatch({ type: "OPEN_COMMAND_BAR", position: mousePos.current, initialKey: key });
        }
      }
    };
    window.addEventListener("message", handler);
    return () => window.removeEventListener("message", handler);
  }, [handleClose]); // handleClose is stable ([] deps)

  // ─── Submit (fire-and-forget for parallel spawning) ───
  const handleSubmit = useCallback((prompt: string) => {
    // Snapshot state via refs so we don't block or go stale
    const currentState = stateRef.current;
    const sourceId = currentState.selectedToolId;
    const sourceTool = sourceId ? currentState.tools[sourceId] : null;
    const isAugment = !!sourceTool && sourceTool.lifecycle === "active";

    // Close command bar immediately so user can type again
    dispatch({ type: "CLOSE_COMMAND_BAR" });

    const ac = new AbortController();

    if (isAugment) {
      // ━━━ AUGMENT: evolve the selected tool in place ━━━
      // Abort any in-flight augment on same tool to prevent races
      if (abortControllers.current[sourceId!]) {
        abortControllers.current[sourceId!].abort();
      }
      abortControllers.current[sourceId!] = ac;

      (async () => {
        try {
          const local = localClassify(prompt);
          const skeletonFn = local ? skeletonRegistry[local.toolType] : null;
          const skeletonHtml = skeletonFn ? skeletonFn(local!.params) : null;

          if (skeletonHtml) {
            dispatch({ type: "UPDATE_TOOL", id: sourceId!, updates: {
              html: skeletonHtml, lifecycle: "active", isStreaming: false,
              title: `${sourceTool!.title} + ${prompt}`,
              toolType: local!.toolType,
            }});
            materialize(mousePos.current.x, mousePos.current.y);
          } else {
            dispatch({ type: "UPDATE_TOOL", id: sourceId!, updates: { isStreaming: true } });
            // Read latest HTML from state so rapid chains stack properly
            const latestHtml = stateRef.current.tools[sourceId!]?.html || sourceTool!.html;
            const augRes = await fetch("/api/augment", {
              method: "POST", headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ existingHtml: latestHtml, prompt, context: sourceTool!.context }),
              signal: ac.signal,
            });
            if (!augRes.ok) throw new Error("Augment failed");
            const reader = augRes.body?.getReader();
            const decoder = new TextDecoder();
            let html = "";
            if (reader) {
              while (true) {
                const { done, value } = await reader.read();
                if (done) break;
                html += decoder.decode(value, { stream: true });
              }
            }
            if (!html.trim()) throw new Error("Empty augment");
            const augTitle = `${sourceTool!.title} + ${prompt}`;
            dispatch({ type: "UPDATE_TOOL", id: sourceId!, updates: {
              html, lifecycle: "active", isStreaming: false,
              title: augTitle,
            }});
            materialize(mousePos.current.x, mousePos.current.y);
            // Cache the augmented result
            fetch("/api/cache", { method: "POST", headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ prompt: augTitle, html, title: augTitle, toolType: sourceTool!.toolType }) }).catch(() => {});
          }
        } catch (err) {
          if ((err as Error).name === "AbortError") return;
          console.error("Augment failed:", err);
          dispatch({ type: "UPDATE_TOOL", id: sourceId!, updates: { lifecycle: "active", isStreaming: false } });
          setToast((err as Error).message || "Failed to augment");
        } finally {
          delete abortControllers.current[sourceId!];
        }
      })();
    } else {
      // ━━━ NEW TOOL ━━━
      const toolId = genId();
      abortControllers.current[toolId] = ac;

      // FAST PATH: local classify + skeleton (zero API calls)
      const local = localClassify(prompt);

      // Instant embed for URLs / domains
      if (local?.toolType === "__embed" && local.params.url) {
        const u = local.params.url as string;
        const embedHtml = makeEmbedHtml(u);
        const size = { width: 900, height: 600 };
        const position = getNextPosition(stateRef.current.tools, size);
        dispatch({ type: "SPAWN_TOOL", tool: { id: toolId, prompt, title: local.displayTitle, toolType: "embed", html: embedHtml, lifecycle: "active", isStreaming: false, context: { url: u }, position, size, zIndex: stateRef.current.nextZIndex } });
        materialize(mousePos.current.x, mousePos.current.y);
        return;
      }

      const localSkeleton = local ? skeletonRegistry[local.toolType] : null;
      const localHtml = localSkeleton ? localSkeleton(local!.params) : null;

      if (localHtml && local) {
        const size = getToolSize(local.toolType);
        const position = getNextPosition(stateRef.current.tools, size);
        dispatch({ type: "SPAWN_TOOL", tool: { id: toolId, prompt, title: local.displayTitle, toolType: local.toolType, html: localHtml, lifecycle: "active", isStreaming: false, context: {}, position, size, zIndex: stateRef.current.nextZIndex } });
        materialize(mousePos.current.x, mousePos.current.y);
        return;
      }

      // SLOW PATH: spawn a loading placeholder immediately, then classify + generate in background
      const placeholderSize = { width: 600, height: 450 };
      const placeholderPos = getNextPosition(stateRef.current.tools, placeholderSize);
      dispatch({ type: "SPAWN_TOOL", tool: { id: toolId, prompt, title: prompt, toolType: "unknown", html: "", lifecycle: "loading", isStreaming: true, context: {}, position: placeholderPos, size: placeholderSize, zIndex: stateRef.current.nextZIndex } });

      (async () => {
        try {
          const classifyRes = await fetch("/api/classify", {
            method: "POST", headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ prompt, context: {} }),
            signal: ac.signal,
          });
          if (!classifyRes.ok) throw new Error("Classification failed");
          const classification = await classifyRes.json();
          if (classification.error) throw new Error("Classification error");

          const title = classification.displayTitle || "Tool";
          const toolType = classification.toolType || "unknown";
          const size = getToolSize(toolType);

          if (classification.mode === "embed" && classification.params?.url) {
            const u = classification.params.url as string;
            const embedHtml = makeEmbedHtml(u);
            dispatch({ type: "UPDATE_TOOL", id: toolId, updates: { html: embedHtml, title, toolType, lifecycle: "active", isStreaming: false, size: { width: 900, height: 600 } } });
            materialize(mousePos.current.x, mousePos.current.y);
            return;
          }

          if (classification.html) {
            dispatch({ type: "UPDATE_TOOL", id: toolId, updates: { html: classification.html, title, toolType, lifecycle: "active", isStreaming: false, size } });
            materialize(mousePos.current.x, mousePos.current.y);
          } else {
            dispatch({ type: "UPDATE_TOOL", id: toolId, updates: { title, toolType, lifecycle: "streaming", size } });
            const genRes = await fetch("/api/generate", {
              method: "POST", headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ prompt, context: {} }),
              signal: ac.signal,
            });
            if (!genRes.ok) throw new Error("Generation failed");
            const reader = genRes.body?.getReader();
            const decoder = new TextDecoder();
            let html = "";
            if (reader) {
              while (true) {
                const { done, value } = await reader.read();
                if (done) break;
                html += decoder.decode(value, { stream: true });
                dispatch({ type: "UPDATE_TOOL", id: toolId, updates: { html } });
              }
            }
            if (!html.trim()) throw new Error("Empty generation");
            dispatch({ type: "UPDATE_TOOL", id: toolId, updates: { html, lifecycle: "active", isStreaming: false } });
            materialize(mousePos.current.x, mousePos.current.y);
            // Cache for future reuse
            fetch("/api/cache", { method: "POST", headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ prompt, html, title, toolType }) }).catch(() => {});
          }
        } catch (err) {
          if ((err as Error).name === "AbortError") return;
          console.error("Failed:", err);
          dispatch({ type: "REMOVE_TOOL", id: toolId });
          setToast((err as Error).message || "Failed to materialize");
        } finally {
          delete abortControllers.current[toolId];
        }
      })();
    }
  }, [materialize, handleClose]);

  const handleSelect = useCallback((id: string) => dispatch({ type: "SELECT_TOOL", id }), []);
  const handleMove = useCallback((id: string, position: { x: number; y: number }) => dispatch({ type: "MOVE_TOOL", id, position }), []);
  const handleResize = useCallback((id: string, size: { width: number; height: number }) => dispatch({ type: "RESIZE_TOOL", id, size }), []);

  // Context chips from selected tool
  const selectedTool = state.selectedToolId ? state.tools[state.selectedToolId] : null;
  const contextChips: string[] = [];
  if (selectedTool?.context.imageData) contextChips.push("image");
  if (selectedTool?.context.text) contextChips.push("text");
  if (selectedTool?.context.url) contextChips.push("url");
  if (selectedTool?.context.data) contextChips.push("data");
  const chainSourceTitle = contextChips.length > 0 ? selectedTool?.title : undefined;

  const hasTools = Object.keys(state.tools).length > 0;

  const handleDockSelectView = useCallback((view: string) => {
    // Toggle behavior: clicking active view closes it
    setActiveEncliviaView(prev => prev === view ? null : view);
  }, []);

  const handleDockStartSession = useCallback(() => {
    setActiveEncliviaView(null);
    playCommandOpen();
    dispatch({ type: "OPEN_COMMAND_BAR", position: { x: window.innerWidth / 2, y: window.innerHeight / 2 }, initialKey: "" });
  }, []);

  return (
    <div className="h-screen w-screen relative overflow-hidden"
      onMouseDown={(e) => { if (e.target === e.currentTarget) dispatch({ type: "SELECT_TOOL", id: "" }); }}>

      {/* Background treatment: dot matrix + vignette (only when no tools) */}
      {!hasTools && (
        <>
          <div className="fixed inset-0 z-0 pointer-events-none"
            style={{
              backgroundImage: "radial-gradient(circle, rgba(255,255,255,0.03) 1px, transparent 1px)",
              backgroundSize: "24px 24px",
            }} />
          <div className="fixed inset-0 z-0 pointer-events-none"
            style={{
              background: "radial-gradient(ellipse at 50% 40%, transparent 0%, rgba(10,10,10,0.6) 50%, rgba(10,10,10,0.95) 100%)",
            }} />
        </>
      )}

      <EmptyState ref={emptyStateRef} hasTools={hasTools} />
      <EncliviaCockpit
        hasTools={hasTools}
        activeView={activeEncliviaView}
        onStartSession={handleDockStartSession}
        onViewChange={setActiveEncliviaView}
        onPendingCountChange={setPendingCount}
      />

      {/* Enclivia dock — visible when no tools are open */}
      {!hasTools && (
        <EncliviaDock
          activeView={activeEncliviaView}
          pendingCount={pendingCount}
          onSelectView={handleDockSelectView}
          onStartSession={handleDockStartSession}
        />
      )}

      {/* Zoomable workspace */}
      <div style={{ transform: `scale(${zoom})`, transformOrigin: "center center", width: "100vw", height: "100vh", position: "absolute", inset: 0 }}>
        <ConnectionLines tools={state.tools} selectedToolId={state.selectedToolId} />
        <AnimatePresence>
          {Object.values(state.tools).map((tool) => (
            <ToolWindow key={tool.id} id={tool.id} title={tool.title} html={tool.html}
              context={tool.context} isStreaming={tool.isStreaming} isClosing={tool.lifecycle === "closing"}
              position={tool.position} size={tool.size} zIndex={tool.zIndex}
              isSelected={state.selectedToolId === tool.id}
              onSelect={handleSelect} onMove={handleMove} onResize={handleResize} />
          ))}
        </AnimatePresence>
      </div>

      {/* ━━━ Bottom toolbar (only when tools are open) ━━━ */}
      {hasTools && (
      <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-[9998] flex items-center gap-1 px-2 py-1.5 rounded-xl bg-[#111]/80 backdrop-blur-xl border border-white/[0.06] shadow-[0_4px_24px_rgba(0,0,0,0.5)]">
        <button onClick={() => setZoom(z => Math.min(3, z + 0.15))}
          className="w-7 h-7 flex items-center justify-center rounded-lg text-white/40 hover:text-white/70 hover:bg-white/[0.06] transition-colors text-sm font-light" title="Zoom in">+</button>
        <button onClick={() => setZoom(1)}
          className="min-w-[42px] h-7 flex items-center justify-center rounded-lg text-white/30 hover:text-white/60 hover:bg-white/[0.06] transition-colors text-[10px] font-medium tabular-nums" title="Reset zoom">
          {Math.round(zoom * 100)}%
        </button>
        <button onClick={() => setZoom(z => Math.max(0.2, z - 0.15))}
          className="w-7 h-7 flex items-center justify-center rounded-lg text-white/40 hover:text-white/70 hover:bg-white/[0.06] transition-colors text-sm font-light" title="Zoom out">&minus;</button>

        <div className="w-px h-4 bg-white/[0.08] mx-1" />

        <button onClick={doLayout}
          className="h-7 px-2.5 flex items-center gap-1.5 rounded-lg text-white/40 hover:text-white/70 hover:bg-white/[0.06] transition-colors text-[11px] font-medium" title="Auto-layout">
          <svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
            <rect x="1" y="1" width="6" height="6" rx="1" /><rect x="9" y="1" width="6" height="6" rx="1" /><rect x="1" y="9" width="6" height="6" rx="1" /><rect x="9" y="9" width="6" height="6" rx="1" />
          </svg>
          Tidy
        </button>

        <div className="w-px h-4 bg-white/[0.08] mx-1" />

        <button onClick={() => { setShowCache(s => !s); if (!showCache) fetch("/api/cache").then(r=>r.json()).then(setCacheEntries).catch(()=>{}); }}
          className="h-7 px-2.5 flex items-center gap-1.5 rounded-lg text-white/40 hover:text-white/70 hover:bg-white/[0.06] transition-colors text-[11px] font-medium" title="Cached tools">
          <svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
            <path d="M2 4c0-1.1 2.7-2 6-2s6 .9 6 2" /><ellipse cx="8" cy="4" rx="6" ry="2" /><path d="M2 4v4c0 1.1 2.7 2 6 2s6-.9 6-2V4" /><path d="M2 8v4c0 1.1 2.7 2 6 2s6-.9 6-2V8" />
          </svg>
          Cache
        </button>

        <div className="w-px h-4 bg-white/[0.08] mx-1" />

        <button onClick={() => setShowHelp(h => !h)}
          className="w-7 h-7 flex items-center justify-center rounded-lg text-white/40 hover:text-white/70 hover:bg-white/[0.06] transition-colors text-[11px] font-medium" title="Help">
          ?
        </button>
      </div>
      )}

      {/* ━━━ Help overlay ━━━ */}
      <AnimatePresence>
        {showHelp && (
          <motion.div
            className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/60 backdrop-blur-sm"
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            onClick={() => setShowHelp(false)}
          >
            <motion.div
              className="bg-[#141414] border border-white/[0.08] rounded-2xl p-8 max-w-md w-full mx-4 shadow-2xl"
              initial={{ scale: 0.95, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.95, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
            >
              <h2 className="text-white/90 text-lg font-light mb-5">How to use Zero</h2>
              <div className="space-y-3 text-[13px] text-white/40 leading-relaxed">
                <div className="flex gap-3"><span className="text-white/20 w-24 shrink-0 text-right font-mono text-[11px]">type anything</span><span>Start typing to summon a tool</span></div>
                <div className="flex gap-3"><span className="text-white/20 w-24 shrink-0 text-right font-mono text-[11px]">select + type</span><span>Chain tools — augment the selected one</span></div>
                <div className="flex gap-3"><span className="text-white/20 w-24 shrink-0 text-right font-mono text-[11px]">url / domain</span><span>Embed any website as a tool</span></div>
                <div className="flex gap-3"><span className="text-white/20 w-24 shrink-0 text-right font-mono text-[11px]">Ctrl + scroll</span><span>Zoom in / out</span></div>
                <div className="flex gap-3"><span className="text-white/20 w-24 shrink-0 text-right font-mono text-[11px]">Escape</span><span>Deselect / close command bar</span></div>
                <div className="flex gap-3"><span className="text-white/20 w-24 shrink-0 text-right font-mono text-[11px]">Delete</span><span>Close selected tool</span></div>
              </div>
              <button onClick={() => setShowHelp(false)} className="mt-6 w-full py-2 rounded-lg bg-white/[0.06] hover:bg-white/[0.1] text-white/50 text-[12px] transition-colors">
                Got it
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ━━━ Cache overlay ━━━ */}
      <AnimatePresence>
        {showCache && (
          <motion.div
            className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/60 backdrop-blur-sm"
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            onClick={() => setShowCache(false)}
          >
            <motion.div
              className="bg-[#141414] border border-white/[0.08] rounded-2xl p-6 max-w-lg w-full mx-4 shadow-2xl max-h-[70vh] flex flex-col"
              initial={{ scale: 0.95, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.95, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-white/90 text-lg font-light">Cached Tools</h2>
                {cacheEntries.length > 0 && (
                  <button onClick={() => { fetch("/api/cache?all=true", { method: "DELETE" }).then(()=>{ setCacheEntries([]); setToast("Cache cleared"); }); }}
                    className="text-[11px] text-red-400/60 hover:text-red-400 transition-colors px-2 py-1 rounded hover:bg-red-500/10">
                    Clear all
                  </button>
                )}
              </div>
              {cacheEntries.length === 0 ? (
                <p className="text-white/25 text-sm py-8 text-center">No cached tools yet. Generated tools are cached automatically.</p>
              ) : (
                <div className="overflow-y-auto flex-1 space-y-1 -mx-2 px-2">
                  {cacheEntries.map((entry, i) => (
                    <div key={i} className="flex items-center justify-between py-2 px-3 rounded-lg hover:bg-white/[0.03] group">
                      <div className="flex-1 min-w-0">
                        <div className="text-[13px] text-white/70 truncate">{entry.title}</div>
                        <div className="text-[11px] text-white/20 truncate">{entry.prompt}</div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0 ml-3">
                        <span className="text-[10px] text-white/15">{new Date(entry.timestamp).toLocaleDateString()}</span>
                        <button onClick={() => {
                          fetch(`/api/cache?prompt=${encodeURIComponent(entry.prompt)}`, { method: "DELETE" })
                            .then(() => setCacheEntries(prev => prev.filter((_, j) => j !== i)));
                        }}
                          className="opacity-0 group-hover:opacity-100 w-6 h-6 flex items-center justify-center rounded text-white/30 hover:text-red-400 hover:bg-red-500/10 transition-all text-xs">
                          &times;
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
              <button onClick={() => setShowCache(false)} className="mt-4 w-full py-2 rounded-lg bg-white/[0.06] hover:bg-white/[0.1] text-white/50 text-[12px] transition-colors">
                Close
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {state.commandBar.isOpen && (
          <CommandBar key="cmd" position={state.commandBar.position} contextChips={contextChips}
            chainSource={chainSourceTitle} isLoading={state.commandBar.isLoading}
            initialKey={state.commandBar.initialKey} onSubmit={handleSubmit}
            onClose={() => dispatch({ type: "CLOSE_COMMAND_BAR" })} />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {toast && <Toast key="toast" message={toast} onDismiss={() => setToast(null)} />}
      </AnimatePresence>
    </div>
  );
}
