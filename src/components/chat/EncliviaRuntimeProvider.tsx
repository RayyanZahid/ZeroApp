"use client";

import type { ReactNode } from "react";
import { AssistantRuntimeProvider } from "@assistant-ui/react";
import { useLocalRuntime } from "@assistant-ui/react";
import type { ChatModelAdapter } from "@assistant-ui/react";
import { useEncliviaRuntime } from "./useEncliviaRuntime";

const placeholderChatModel: ChatModelAdapter = {
  async run() {
    return { content: [] };
  },
};

function SessionRuntimeProvider({
  children,
  sessionId,
}: {
  children: ReactNode;
  sessionId: string;
}) {
  const runtime = useEncliviaRuntime({ sessionId });
  return (
    <AssistantRuntimeProvider runtime={runtime}>
      {children}
    </AssistantRuntimeProvider>
  );
}

function FallbackRuntimeProvider({ children }: { children: ReactNode }) {
  const runtime = useLocalRuntime(placeholderChatModel);
  return (
    <AssistantRuntimeProvider runtime={runtime}>
      {children}
    </AssistantRuntimeProvider>
  );
}

export default function EncliviaRuntimeProvider({
  children,
  sessionId,
}: {
  children: ReactNode;
  sessionId?: string;
}) {
  if (sessionId) {
    return (
      <SessionRuntimeProvider sessionId={sessionId}>
        {children}
      </SessionRuntimeProvider>
    );
  }
  return (
    <FallbackRuntimeProvider>{children}</FallbackRuntimeProvider>
  );
}
