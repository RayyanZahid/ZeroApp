import { backendFetch } from "@/lib/backend";
import { createSSEToDataStreamTransform } from "@/lib/stream-utils";

export async function POST(request: Request) {
  const body = await request.json();
  const { sessionId, messages } = body;

  if (!sessionId) {
    return Response.json({ error: "sessionId is required" }, { status: 400 });
  }

  // Extract latest user message content
  const userMessage = [...(messages ?? [])].reverse().find(
    (m: { role: string }) => m.role === "user"
  );
  if (!userMessage) {
    return Response.json({ error: "No user message found" }, { status: 400 });
  }

  const content =
    typeof userMessage.content === "string"
      ? userMessage.content
      : Array.isArray(userMessage.content)
        ? userMessage.content.find((p: { type: string; text?: string }) => p.type === "text")?.text ?? ""
        : "";

  if (!content) {
    return Response.json({ error: "Empty message content" }, { status: 400 });
  }

  const res = await backendFetch(`/api/sessions/${sessionId}/messages`, {
    method: "POST",
    body: JSON.stringify({ content }),
  });

  if (!res.ok) {
    const errorBody = await res.text();
    return new Response(errorBody, {
      status: res.status,
      headers: { "Content-Type": "application/json" },
    });
  }

  if (!res.body) {
    return Response.json({ error: "No response body from backend" }, { status: 500 });
  }

  const transformed = res.body.pipeThrough(createSSEToDataStreamTransform());

  return new Response(transformed, {
    status: 200,
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "X-Vercel-AI-Data-Stream": "v1",
      "Cache-Control": "no-cache",
    },
  });
}
