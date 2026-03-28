"use client";

import type { FC } from "react";
import { MarkdownTextPrimitive } from "@assistant-ui/react-markdown";
import type { CodeHeaderProps } from "@assistant-ui/react-markdown";
import remarkGfm from "remark-gfm";

const CodeHeader: FC<CodeHeaderProps> = ({ language }) => {
  if (!language) return null;
  return (
    <div
      className="flex items-center px-3 py-1.5 rounded-t-lg"
      style={{
        background: "rgba(255,255,255,0.05)",
        borderBottom: "1px solid rgba(255,255,255,0.06)",
      }}
    >
      <span className="text-[10px] font-semibold uppercase tracking-wider text-white/40">
        {language}
      </span>
    </div>
  );
};

export default function MarkdownText() {
  return (
    <MarkdownTextPrimitive
      remarkPlugins={[remarkGfm]}
      className="prose prose-invert prose-sm max-w-none"
      components={{
        CodeHeader,
        pre: ({ children }) => (
          <pre
            className="rounded-lg overflow-x-auto my-2"
            style={{ background: "rgba(255,255,255,0.03)" }}
          >
            {children}
          </pre>
        ),
        code: ({ children, className }) => {
          const isBlock = className?.startsWith("language-");
          if (isBlock) {
            return <code className={`${className} text-[13px] leading-relaxed`}>{children}</code>;
          }
          return (
            <code className="bg-white/[0.06] px-1 rounded text-[13px]">
              {children}
            </code>
          );
        },
        table: ({ children }) => (
          <div className="overflow-x-auto my-2">
            <table className="text-[13px] border-collapse" style={{ borderColor: "rgba(255,255,255,0.1)" }}>
              {children}
            </table>
          </div>
        ),
        th: ({ children }) => (
          <th className="px-3 py-1.5 text-left text-white/60 font-medium" style={{ borderBottom: "1px solid rgba(255,255,255,0.1)" }}>
            {children}
          </th>
        ),
        td: ({ children }) => (
          <td className="px-3 py-1.5 text-white/50" style={{ borderBottom: "1px solid rgba(255,255,255,0.06)" }}>
            {children}
          </td>
        ),
      }}
    />
  );
}
