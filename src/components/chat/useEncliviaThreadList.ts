import type { RemoteThreadListAdapter } from "@assistant-ui/react";
import type { AssistantStream } from "assistant-stream";
import { listSessions, createSession, getSession } from "@/lib/mojo";

export function createEncliviaThreadListAdapter(): RemoteThreadListAdapter {
  return {
    async list() {
      const sessions = await listSessions();
      return {
        threads: sessions.map((s) => ({
          remoteId: s.id,
          title: s.title ?? undefined,
          status: s.status === "archived" ? ("archived" as const) : ("regular" as const),
        })),
      };
    },

    async initialize(_threadId: string) {
      const result = await createSession();
      return {
        remoteId: result.session.id,
        externalId: undefined,
      };
    },

    async fetch(remoteId: string) {
      const detail = await getSession(remoteId);
      return {
        remoteId: detail.session.id,
        title: detail.session.title ?? undefined,
        status:
          detail.session.status === "archived"
            ? ("archived" as const)
            : ("regular" as const),
      };
    },

    // STUB: backend has no PUT endpoint for renaming sessions
    async rename() {},

    // STUB: backend has no archive endpoint
    async archive() {},

    // STUB: backend has no unarchive endpoint
    async unarchive() {},

    // STUB: backend has no DELETE endpoint for sessions
    async delete() {},

    // STUB: no backend title generation — return an immediately-closing stream
    async generateTitle() {
      return new ReadableStream({
        start(controller) {
          controller.close();
        },
      }) as AssistantStream;
    },
  };
}
