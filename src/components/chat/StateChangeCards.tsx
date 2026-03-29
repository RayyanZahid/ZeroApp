"use client";

import { useState, useMemo } from "react";
import { useMessage } from "@assistant-ui/react";
import type { StateChange } from "@/lib/mojo";
import StateChangeCard from "./StateChangeCard";

function isStateChange(value: unknown): value is StateChange {
  if (!value || typeof value !== "object") return false;
  const obj = value as Record<string, unknown>;
  return (
    typeof obj.id === "string" &&
    typeof obj.type === "string" &&
    typeof obj.entryTitle === "string" &&
    ["added", "updated", "removed"].includes(obj.type as string)
  );
}

export default function StateChangeCards() {
  const annotations = useMessage(
    (s) => s.metadata?.unstable_annotations,
  );

  const [statusOverrides, setStatusOverrides] = useState<
    Map<string, boolean>
  >(new Map());

  const changes = useMemo(() => {
    if (!annotations || !Array.isArray(annotations)) return [];

    const result: StateChange[] = [];
    for (const annotation of annotations) {
      // Each [CHANGES] event becomes a type 2: annotation wrapping [change]
      if (Array.isArray(annotation)) {
        for (const item of annotation) {
          if (isStateChange(item)) result.push(item as StateChange);
        }
      } else if (isStateChange(annotation)) {
        result.push(annotation as StateChange);
      }
    }
    return result;
  }, [annotations]);

  if (changes.length === 0) return null;

  function handleStatusChange(id: string, accepted: boolean) {
    setStatusOverrides((prev) => new Map(prev).set(id, accepted));
  }

  return (
    <div className="space-y-2 mt-2">
      {changes.map((change) => {
        const override = statusOverrides.get(change.id);
        const effectiveChange =
          override !== undefined
            ? { ...change, accepted: override }
            : change;
        return (
          <StateChangeCard
            key={change.id}
            change={effectiveChange}
            onStatusChange={handleStatusChange}
          />
        );
      })}
    </div>
  );
}
