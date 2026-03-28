"use client";

import { useDataStreamRuntime } from "@assistant-ui/react-data-stream";

export function useEncliviaRuntime({ sessionId }: { sessionId: string }) {
  return useDataStreamRuntime({
    api: "/api/chat/stream",
    body: { sessionId },
  });
}
