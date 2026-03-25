"use client";

import { useEffect, useRef, useState, useCallback, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";

// ─── Loading emojis — each tool gets a unique one ───
const LOADING_EMOJIS = [
  "👁️‍🗨️", "🫠", "🦑", "🧿", "🪬", "🫀", "🧫", "🕳️", "🌋", "👾",
  "🦠", "🔮", "🪩", "🫧", "🧬", "🌀", "🐉", "🪸", "🛸", "🎭",
  "🧊", "💀", "🫨", "🦷", "🪼", "🧪", "🏴‍☠️", "🗿", "🦎", "🌚",
  "🫥", "🧲", "🪐", "🍄", "🐙", "🔬", "🪅", "🎪", "🏮", "👻",
];

const LOADING_VERBS = [
  "conjuring", "hallucinating", "summoning", "manifesting", "brewing",
  "transmuting", "channeling", "incubating", "dreaming up", "synthesizing",
  "warping", "extracting", "distilling", "invoking", "unfolding",
  "materializing", "weaving", "concocting", "awakening", "compiling",
];

function getLoadingEmoji(id: string): string {
  let hash = 0;
  for (let i = 0; i < id.length; i++) hash = ((hash << 5) - hash + id.charCodeAt(i)) | 0;
  return LOADING_EMOJIS[Math.abs(hash) % LOADING_EMOJIS.length];
}

function getLoadingVerb(id: string): string {
  let hash = 0;
  for (let i = 0; i < id.length; i++) hash = ((hash << 7) - hash + id.charCodeAt(i)) | 0;
  return LOADING_VERBS[Math.abs(hash) % LOADING_VERBS.length];
}

interface ZeroContext {
  imageData?: string;
  text?: string;
  url?: string;
  data?: unknown;
  [key: string]: unknown;
}

interface ToolWindowProps {
  id: string;
  title: string;
  html: string;
  context?: ZeroContext;
  isStreaming: boolean;
  isClosing: boolean;
  position: { x: number; y: number };
  size: { width: number; height: number };
  zIndex: number;
  isSelected: boolean;
  onSelect: (id: string) => void;
  onMove: (id: string, pos: { x: number; y: number }) => void;
  onResize: (id: string, size: { width: number; height: number }) => void;
}

export default function ToolWindow({
  id, title, html, context, isStreaming, isClosing,
  position, size, zIndex, isSelected,
  onSelect, onMove, onResize,
}: ToolWindowProps) {
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const codeRef = useRef<HTMLPreElement>(null);
  const [showCode, setShowCode] = useState(true);
  const hasEverLoaded = useRef(false); // track if tool has shown content before
  const dragRef = useRef<{ startX: number; startY: number; origX: number; origY: number } | null>(null);
  const resizeRef = useRef<{ startX: number; startY: number; origW: number; origH: number } | null>(null);

  useEffect(() => {
    if (isStreaming && !hasEverLoaded.current) {
      // Only show code overlay for FIRST load (new tools), not augments
      setShowCode(true);
    } else if (!isStreaming && html) {
      hasEverLoaded.current = true;
      const t = setTimeout(() => setShowCode(false), 150);
      return () => clearTimeout(t);
    }
  }, [isStreaming, html]);

  useEffect(() => {
    if (codeRef.current && showCode) codeRef.current.scrollTop = codeRef.current.scrollHeight;
  }, [html, showCode]);

  const onIframeLoad = useCallback(() => {
    if (iframeRef.current?.contentWindow && context && Object.keys(context).length > 0) {
      iframeRef.current.contentWindow.postMessage({ type: "init-context", data: context }, "*");
    }
  }, [context]);

  // For augments: show iframe immediately (no code overlay). Only use code overlay for first-time streaming.
  const shouldShowIframe = hasEverLoaded.current || !showCode;
  // Memoize to prevent iframe reload on every parent re-render
  const iframeHtml = useMemo(
    () => shouldShowIframe && html ? injectBootstrap(html, id) : "",
    [shouldShowIframe, html, id]
  );

  // --- Drag ---
  const onDragStart = useCallback((e: React.PointerEvent) => {
    e.preventDefault(); e.stopPropagation();
    onSelect(id);
    dragRef.current = { startX: e.clientX, startY: e.clientY, origX: position.x, origY: position.y };
    (e.target as HTMLElement).setPointerCapture(e.pointerId);
  }, [id, position, onSelect]);
  const onDragMove = useCallback((e: React.PointerEvent) => {
    if (!dragRef.current) return;
    onMove(id, { x: dragRef.current.origX + e.clientX - dragRef.current.startX, y: dragRef.current.origY + e.clientY - dragRef.current.startY });
  }, [id, onMove]);
  const onDragEnd = useCallback(() => { dragRef.current = null; }, []);

  // --- Resize ---
  const onResizeStart = useCallback((e: React.PointerEvent) => {
    e.preventDefault(); e.stopPropagation();
    resizeRef.current = { startX: e.clientX, startY: e.clientY, origW: size.width, origH: size.height };
    (e.target as HTMLElement).setPointerCapture(e.pointerId);
  }, [size]);
  const onResizeMove = useCallback((e: React.PointerEvent) => {
    if (!resizeRef.current) return;
    onResize(id, { width: Math.max(280, resizeRef.current.origW + e.clientX - resizeRef.current.startX), height: Math.max(180, resizeRef.current.origH + e.clientY - resizeRef.current.startY) });
  }, [id, onResize]);
  const onResizeEnd = useCallback(() => { resizeRef.current = null; }, []);


  const HANDLE = 5;

  return (
    <motion.div
      className="fixed"
      style={{ zIndex }}
      initial={{ opacity: 0, scale: 0.92, filter: "blur(8px)", left: position.x, top: position.y, width: size.width, height: size.height }}
      animate={isClosing
        ? { opacity: 0, scale: 0.96, filter: "blur(10px)", left: position.x, top: position.y, width: size.width, height: size.height }
        : { opacity: 1, scale: 1, filter: "blur(0px)", left: position.x, top: position.y, width: size.width, height: size.height }}
      transition={{ duration: isClosing ? 0.3 : 0.35, ease: [0.25, 0.1, 0.25, 1] }}
    >
      <div className="w-full h-full relative rounded-lg overflow-hidden">
        {/* Drag zone */}
        <div className="absolute top-0 left-0 right-0 h-2.5 z-30 cursor-grab active:cursor-grabbing"
          onPointerDown={onDragStart} onPointerMove={onDragMove} onPointerUp={onDragEnd} />

        {/* Always-visible title */}
        <div className={`absolute top-1.5 left-2.5 z-20 pointer-events-none transition-opacity duration-200
                        ${isSelected ? "opacity-0" : "opacity-25"}`}>
          <span className="text-[9px] text-white font-medium">{title}</span>
        </div>

        {/* Shimmer */}
        {isStreaming && (
          <div className="absolute top-0 left-0 right-0 z-20 h-[3px]">
            <div className="h-full animate-shimmer-fast bg-gradient-to-r from-transparent via-indigo-500/40 to-transparent bg-[length:200%_100%]" />
          </div>
        )}

        {/* Loading emoji — shown before any HTML arrives */}
        <AnimatePresence>
          {isStreaming && !html && (
            <motion.div
              className="absolute inset-0 z-10 bg-[#0a0a0a] rounded-lg flex flex-col items-center justify-center gap-4"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0, scale: 1.1 }}
              transition={{ duration: 0.3 }}
            >
              <motion.div
                className="text-5xl"
                animate={{ y: [0, -12, 0], rotate: [0, 5, -5, 0] }}
                transition={{ duration: 1.5, repeat: Infinity, ease: "easeInOut" }}
              >
                {getLoadingEmoji(id)}
              </motion.div>
              <motion.span
                className="text-sm text-white/60 font-light tracking-wide"
                animate={{ opacity: [0.4, 0.8, 0.4] }}
                transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}
              >
                {getLoadingVerb(id)}...
              </motion.span>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Streaming overlay */}
        {showCode && html && (
          <div className="absolute inset-0 z-10 bg-[#0a0a0a] overflow-hidden rounded-lg">
            <pre ref={codeRef} className="h-full w-full overflow-auto p-3 pt-4 text-[10px] leading-relaxed font-mono text-indigo-300/25 whitespace-pre-wrap break-all scrollbar-hide">
              {html}
            </pre>
            <div className="absolute bottom-0 left-0 right-0 h-16 bg-gradient-to-t from-[#0a0a0a] to-transparent pointer-events-none" />
          </div>
        )}

        {/* Iframe */}
        <iframe ref={iframeRef} srcDoc={iframeHtml} onLoad={onIframeLoad}
          sandbox="allow-scripts allow-modals allow-forms allow-same-origin allow-popups allow-top-navigation-by-user-activation"
          className="w-full h-full border-none bg-[#0a0a0a] rounded-lg" title={title}
          onMouseDown={() => onSelect(id)} />

        {/* Resize handle — bigger, visible dot */}
        <div className="absolute bottom-0 right-0 w-4 h-4 cursor-nwse-resize z-30 group"
          onPointerDown={onResizeStart} onPointerMove={onResizeMove} onPointerUp={onResizeEnd}>
          <div className="absolute bottom-1 right-1 w-1.5 h-1.5 rounded-full bg-white/10 group-hover:bg-indigo-500/50 transition-colors" />
        </div>
      </div>

      {/* ━━━ SELECTION BOUNDS ━━━ */}
      {isSelected && !isClosing && (
        <div className="absolute inset-[-2px] pointer-events-none z-40">
          <div className="w-full h-full rounded-lg border-[1.5px] border-indigo-500/60" />
          {/* Corner handles */}
          {[
            { cls: "-top-[3px] -left-[3px]", cursor: "" },
            { cls: "-top-[3px] -right-[3px]", cursor: "" },
            { cls: "-bottom-[3px] -left-[3px]", cursor: "" },
          ].map((h, i) => (
            <div key={i} className={`absolute ${h.cls} bg-indigo-500 rounded-[1px]`}
              style={{ width: HANDLE*2+1, height: HANDLE*2+1 }} />
          ))}
          {/* Bottom-right: resize */}
          <div className="absolute -bottom-[3px] -right-[3px] bg-indigo-500 rounded-[1px] cursor-nwse-resize pointer-events-auto"
            style={{ width: HANDLE*2+1, height: HANDLE*2+1 }}
            onPointerDown={onResizeStart} onPointerMove={onResizeMove} onPointerUp={onResizeEnd} />

          {/* Title label */}
          <div className="absolute -top-6 left-0 pointer-events-none">
            <span className="text-[10px] text-indigo-400/70 font-medium bg-indigo-500/10 px-2 py-0.5 rounded">
              {title}
            </span>
          </div>

        </div>
      )}
    </motion.div>
  );
}

function injectBootstrap(html: string, toolId: string): string {
  const bootstrap = `<style>
::-webkit-scrollbar{display:none!important}
*{scrollbar-width:none!important;-ms-overflow-style:none!important}
</style>
<script>
window.__ZERO_CONTEXT__=window.__ZERO_CONTEXT__||{};
window.__ZERO_TOOL_ID__='${toolId}';
window.addEventListener('message',function(e){
  if(e.data&&e.data.type==='init-context'&&e.data.data){
    Object.assign(window.__ZERO_CONTEXT__,e.data.data);
    window.dispatchEvent(new CustomEvent('zero-context-ready',{detail:window.__ZERO_CONTEXT__}));
  }
});
// Intercept ALL postMessage calls to inject toolId automatically
(function(){
  var _real=window.parent.postMessage.bind(window.parent);
  window.parent.postMessage=function(msg,origin){
    // Convert legacy string 'dissolve' to object with toolId
    if(msg==='dissolve'){msg={type:'dissolve',toolId:'${toolId}'};}
    if(msg&&typeof msg==='object'&&msg.type&&!msg.toolId){msg.toolId='${toolId}';}
    return _real(msg,origin||'*');
  };
})();
// Forward keystrokes to parent so command bar opens even when iframe has focus
document.addEventListener('keydown',function(e){
  var t=e.target&&e.target.tagName;
  if(t==='INPUT'||t==='TEXTAREA'||t==='SELECT')return;
  if(e.key==='Delete'||e.key==='Backspace'||e.key==='Escape'){
    window.parent.postMessage({type:'key',key:e.key},'*');
    return;
  }
  if(e.ctrlKey||e.metaKey||e.altKey)return;
  if(['Control','Alt','Shift','Meta','Tab','CapsLock'].indexOf(e.key)>=0)return;
  e.preventDefault();
  window.parent.postMessage({type:'key',key:e.key},'*');
});
</script>`;
  const headMatch = html.match(/<head[^>]*>/i);
  if (headMatch) { const i = html.indexOf(headMatch[0]) + headMatch[0].length; return html.slice(0, i) + bootstrap + html.slice(i); }
  const bodyMatch = html.match(/<body[^>]*>/i);
  if (bodyMatch) { const i = html.indexOf(bodyMatch[0]) + bodyMatch[0].length; return html.slice(0, i) + bootstrap + html.slice(i); }
  return bootstrap + html;
}
