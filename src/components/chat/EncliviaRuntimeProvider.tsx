"use client";

import type { ReactNode } from "react";
import { AssistantRuntimeProvider } from "@assistant-ui/react";
import { useLocalRuntime } from "@assistant-ui/react";
import type { ChatModelAdapter } from "@assistant-ui/react";

// Placeholder chat model — will be replaced by useDataStreamRuntime in P6
const placeholderChatModel: ChatModelAdapter = {
  async run() {
    return { content: [] };
  },
};

export default function EncliviaRuntimeProvider({
  children,
}: {
  children: ReactNode;
}) {
  const runtime = useLocalRuntime(placeholderChatModel);

  return (
    <AssistantRuntimeProvider runtime={runtime}>
      {children}
    </AssistantRuntimeProvider>
  );
}
