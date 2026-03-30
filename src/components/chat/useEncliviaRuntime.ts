"use client";

import { useState, useEffect } from "react";
import { useThreadListItemRuntime } from "@assistant-ui/react";
import { useDataStreamRuntime } from "@assistant-ui/react-data-stream";
import { getSession, type SessionMessage } from "@/lib/mojo";
import type { ThreadMessageLike } from "@assistant-ui/react";

function toThreadMessageLike(msg: SessionMessage): ThreadMessageLike {
  return {
    id: msg.id,
    role: msg.role,
    content: msg.content,
    createdAt: new Date(msg.createdAt),
  };
}

export function useEncliviaRuntime() {
  const threadListItem = useThreadListItemRuntime();
  const { remoteId } = threadListItem.getState();
  const [initialMessages, setInitialMessages] = useState<
    ThreadMessageLike[] | undefined
  >(undefined);

  useEffect(() => {
    if (!remoteId) {
      setInitialMessages(undefined);
      return;
    }
    let cancelled = false;
    getSession(remoteId)
      .then((detail) => {
        if (cancelled) return;
        if (detail.messages?.length) {
          setInitialMessages(detail.messages.map(toThreadMessageLike));
        } else {
          setInitialMessages(undefined);
        }
      })
      .catch(() => {
        if (!cancelled) setInitialMessages(undefined);
      });
    return () => {
      cancelled = true;
    };
  }, [remoteId]);

  return useDataStreamRuntime({
    api: "/api/chat/stream",
    protocol: "data-stream",
    body: () => ({ sessionId: threadListItem.getState().remoteId }),
    initialMessages,
  });
}
