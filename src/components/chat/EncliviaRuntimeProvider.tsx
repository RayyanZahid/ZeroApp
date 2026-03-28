"use client";

import type { ReactNode } from "react";
import {
  AssistantRuntimeProvider,
  useRemoteThreadListRuntime,
} from "@assistant-ui/react";
import { useEncliviaRuntime } from "./useEncliviaRuntime";
import { createEncliviaThreadListAdapter } from "./useEncliviaThreadList";

const adapter = createEncliviaThreadListAdapter();

export default function EncliviaRuntimeProvider({
  children,
}: {
  children: ReactNode;
}) {
  const runtime = useRemoteThreadListRuntime({
    runtimeHook: useEncliviaRuntime,
    adapter,
  });

  return (
    <AssistantRuntimeProvider runtime={runtime}>
      {children}
    </AssistantRuntimeProvider>
  );
}
