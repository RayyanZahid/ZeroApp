"use client";

import {
  ThreadPrimitive,
  ComposerPrimitive,
  MessagePrimitive,
} from "@assistant-ui/react";
import MarkdownText from "./MarkdownText";
import StateChangeCards from "./StateChangeCards";

function UserMessage() {
  return (
    <div className="flex justify-end">
      <div className="max-w-[80%] ml-12">
        <div
          className="relative overflow-hidden rounded-2xl rounded-br-md px-4 py-3"
          style={{
            background:
              "linear-gradient(135deg, rgba(99,102,241,0.12), rgba(99,102,241,0.04))",
            backdropFilter: "blur(24px)",
            WebkitBackdropFilter: "blur(24px)",
            border: "1px solid rgba(99,102,241,0.15)",
            boxShadow:
              "0 4px 32px rgba(0,0,0,0.4), inset 0 1px 0 rgba(255,255,255,0.05)",
          }}
        >
          <MessagePrimitive.Content
            components={{
              Text: ({ text }) => (
                <p className="text-[13px] leading-relaxed text-white/75 whitespace-pre-wrap">
                  {text}
                </p>
              ),
            }}
          />
        </div>
      </div>
    </div>
  );
}

function AssistantMessage() {
  return (
    <div className="flex justify-start">
      <div className="max-w-[80%] mr-12">
        <div
          className="relative overflow-hidden rounded-2xl rounded-bl-md px-4 py-3"
          style={{
            background: "rgba(255,255,255,0.04)",
            backdropFilter: "blur(24px)",
            WebkitBackdropFilter: "blur(24px)",
            border: "1px solid rgba(255,255,255,0.07)",
            boxShadow:
              "0 4px 32px rgba(0,0,0,0.4), inset 0 1px 0 rgba(255,255,255,0.05)",
          }}
        >
          <MessagePrimitive.Content
            components={{
              Text: MarkdownText,
            }}
          />
        </div>
        <StateChangeCards />
      </div>
    </div>
  );
}

function Composer() {
  return (
    <ComposerPrimitive.Root className="shrink-0 px-5 pb-4 pt-2">
      <div
        className="relative overflow-hidden rounded-xl"
        style={{
          background: "rgba(255,255,255,0.04)",
          backdropFilter: "blur(24px)",
          WebkitBackdropFilter: "blur(24px)",
          border: "1px solid rgba(255,255,255,0.07)",
          boxShadow:
            "0 4px 32px rgba(0,0,0,0.4), inset 0 1px 0 rgba(255,255,255,0.05)",
        }}
      >
        <div className="flex items-center gap-3 px-4 py-3">
          <ComposerPrimitive.Input
            placeholder="Type a message..."
            className="flex-1 bg-transparent text-sm text-white/80 placeholder:text-white/20 outline-none resize-none"
            autoFocus
          />
          <ThreadPrimitive.If running={false}>
            <ComposerPrimitive.Send className="flex items-center justify-center w-8 h-8 rounded-lg bg-indigo-500/20 text-indigo-400 hover:bg-indigo-500/30 transition-all cursor-pointer disabled:text-white/15 disabled:bg-transparent disabled:cursor-not-allowed">
              <svg
                width="16"
                height="16"
                viewBox="0 0 16 16"
                fill="none"
              >
                <path
                  d="M2 8h12M8 2l6 6-6 6"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </ComposerPrimitive.Send>
          </ThreadPrimitive.If>
          <ThreadPrimitive.If running>
            <ComposerPrimitive.Cancel className="flex items-center justify-center w-8 h-8 rounded-lg text-white/40 hover:text-white/70 hover:bg-white/5 transition-all cursor-pointer">
              <svg
                width="16"
                height="16"
                viewBox="0 0 16 16"
                fill="none"
              >
                <rect
                  x="3"
                  y="3"
                  width="10"
                  height="10"
                  rx="2"
                  fill="currentColor"
                />
              </svg>
            </ComposerPrimitive.Cancel>
          </ThreadPrimitive.If>
        </div>
      </div>
    </ComposerPrimitive.Root>
  );
}

export default function Thread() {
  return (
    <ThreadPrimitive.Root className="flex flex-col h-full">
      <ThreadPrimitive.Viewport className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
        <ThreadPrimitive.Empty>
          <div className="flex flex-col items-center justify-center h-full text-center">
            <div
              className="w-10 h-10 rounded-xl flex items-center justify-center mb-3"
              style={{
                background: "rgba(99,102,241,0.1)",
                border: "1px solid rgba(99,102,241,0.15)",
              }}
            >
              <svg width="18" height="18" viewBox="0 0 16 16" fill="none">
                <path
                  d="M8 2C4.69 2 2 4.24 2 7c0 1.52.82 2.87 2.1 3.73-.06.72-.35 1.4-.78 1.97a.25.25 0 00.22.38c1.2-.04 2.3-.5 3.12-1.22.43.08.88.14 1.34.14 3.31 0 6-2.24 6-5s-2.69-5-6-5z"
                  stroke="rgba(99,102,241,0.5)"
                  strokeWidth="1.2"
                  fill="none"
                />
              </svg>
            </div>
            <p className="text-sm text-white/30">Start a conversation</p>
            <p className="text-[11px] text-white/15 mt-1">
              Your context has been loaded. Ask anything.
            </p>
          </div>
        </ThreadPrimitive.Empty>

        <ThreadPrimitive.Messages
          components={{
            UserMessage,
            AssistantMessage,
          }}
        />
      </ThreadPrimitive.Viewport>

      <Composer />
    </ThreadPrimitive.Root>
  );
}
