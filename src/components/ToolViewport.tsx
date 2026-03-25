"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";

interface ZeroContext {
  imageData?: string;
  text?: string;
  url?: string;
  data?: unknown;
  [key: string]: unknown;
}

export default function ToolViewport({
  html,
  title,
  context,
  onDissolve,
  isDissolving,
  isStreaming,
}: {
  html: string;
  title: string;
  context?: ZeroContext;
  onDissolve: () => void;
  isDissolving: boolean;
  isStreaming: boolean;
}) {
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const codeRef = useRef<HTMLPreElement>(null);
  const [showCode, setShowCode] = useState(true);

  useEffect(() => {
    if (isStreaming) {
      setShowCode(true);
    } else if (html) {
      const t = setTimeout(() => setShowCode(false), 300);
      return () => clearTimeout(t);
    }
  }, [isStreaming, html]);

  useEffect(() => {
    if (codeRef.current && showCode) {
      codeRef.current.scrollTop = codeRef.current.scrollHeight;
    }
  }, [html, showCode]);

  // Send context to iframe via postMessage after it loads
  const onIframeLoad = useCallback(() => {
    if (iframeRef.current?.contentWindow && context && Object.keys(context).length > 0) {
      iframeRef.current.contentWindow.postMessage(
        { type: "init-context", data: context },
        "*"
      );
    }
  }, [context]);

  // Inject a small bootstrap script that listens for context,
  // instead of embedding the entire context in the HTML
  const htmlWithBootstrap = !showCode && html
    ? injectBootstrap(html)
    : "";

  return (
    <motion.div
      className="flex-1 relative"
      initial={{ opacity: 0, scale: 0.97, filter: "blur(6px)" }}
      animate={
        isDissolving
          ? { opacity: 0, scale: 1.03, filter: "blur(24px)" }
          : { opacity: 1, scale: 1, filter: "blur(0px)" }
      }
      exit={{ opacity: 0, scale: 1.03, filter: "blur(24px)" }}
      transition={{ duration: isDissolving ? 0.8 : 0.4, ease: "easeOut" }}
    >
      {isStreaming && (
        <div className="absolute top-0 left-0 right-0 z-20 h-[2px]">
          <div className="h-full animate-shimmer bg-gradient-to-r from-transparent via-indigo-500 to-transparent bg-[length:200%_100%]" />
        </div>
      )}

      <AnimatePresence>
        {showCode && html && (
          <motion.div
            className="absolute inset-0 z-10 bg-[#0a0a0a] overflow-hidden"
            initial={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.5, ease: "easeInOut" }}
          >
            <div className="absolute top-0 left-0 right-0 h-16 bg-gradient-to-b from-[#0a0a0a] to-transparent z-10 pointer-events-none" />
            <div className="absolute top-3 left-4 z-20 flex items-center gap-2">
              <div className="w-2 h-2 rounded-full bg-indigo-500 animate-pulse" />
              <span className="text-indigo-400/70 text-xs font-mono">
                materializing {title.toLowerCase()}...
              </span>
            </div>
            <pre
              ref={codeRef}
              className="h-full w-full overflow-auto p-4 pt-12 text-[11px] leading-relaxed font-mono
                         text-indigo-300/40 selection:bg-indigo-500/20 whitespace-pre-wrap break-all"
            >
              {html}
            </pre>
            <div className="absolute bottom-0 left-0 right-0 h-24 bg-gradient-to-t from-[#0a0a0a] to-transparent pointer-events-none" />
          </motion.div>
        )}
      </AnimatePresence>

      <iframe
        ref={iframeRef}
        srcDoc={htmlWithBootstrap}
        onLoad={onIframeLoad}
        sandbox="allow-scripts allow-modals allow-forms allow-same-origin allow-popups"
        className="w-full h-full border-none bg-[#0a0a0a]"
        title={title}
      />
    </motion.div>
  );
}

/**
 * Inject a tiny bootstrap script that listens for context via postMessage.
 * This replaces injecting the massive context JSON directly into the HTML.
 */
function injectBootstrap(html: string): string {
  const bootstrap = `<script>
window.__ZERO_CONTEXT__=window.__ZERO_CONTEXT__||{};
window.addEventListener('message',function(e){
  if(e.data&&e.data.type==='init-context'&&e.data.data){
    Object.assign(window.__ZERO_CONTEXT__,e.data.data);
    window.dispatchEvent(new CustomEvent('zero-context-ready',{detail:window.__ZERO_CONTEXT__}));
  }
});
</script>`;

  const headMatch = html.match(/<head[^>]*>/i);
  if (headMatch) {
    const idx = html.indexOf(headMatch[0]) + headMatch[0].length;
    return html.slice(0, idx) + bootstrap + html.slice(idx);
  }
  const bodyMatch = html.match(/<body[^>]*>/i);
  if (bodyMatch) {
    const idx = html.indexOf(bodyMatch[0]) + bodyMatch[0].length;
    return html.slice(0, idx) + bootstrap + html.slice(idx);
  }
  return bootstrap + html;
}
