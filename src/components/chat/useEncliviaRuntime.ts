"use client";

import { useThreadListItemRuntime } from "@assistant-ui/react";
import { useDataStreamRuntime } from "@assistant-ui/react-data-stream";

export function useEncliviaRuntime() {
  const threadListItem = useThreadListItemRuntime();
  const { remoteId } = threadListItem.getState();

  return useDataStreamRuntime({
    api: "/api/chat/stream",
    body: { sessionId: remoteId },
  });
}
