/**
 * SSE-to-DataStream transform utilities.
 * Converts FastAPI SSE responses into Vercel AI SDK DataStream protocol (v1).
 */

const encoder = new TextEncoder();
const decoder = new TextDecoder();

export function formatDataStreamChunk(type: string, value: unknown): string {
  return `${type}:${JSON.stringify(value)}\n`;
}

/**
 * Creates a TransformStream that converts SSE (Server-Sent Events) bytes
 * into DataStream protocol bytes.
 *
 * SSE input format:  `data: <payload>\n\n`
 * DataStream output: `{type}:{json}\n`
 *
 * Routing rules:
 *   - `[DONE]`       → `d:{"finishReason":"stop",...}`
 *   - `[ERROR] msg`  → `3:"msg"` then `d:{"finishReason":"error",...}`
 *   - `[CHANGES]{…}` → `2:[{…}]`
 *   - plain text      → `0:"text"`
 */
export function createSSEToDataStreamTransform(): TransformStream<Uint8Array, Uint8Array> {
  let buffer = "";

  return new TransformStream<Uint8Array, Uint8Array>({
    transform(chunk, controller) {
      buffer += decoder.decode(chunk, { stream: true });

      const parts = buffer.split("\n\n");
      // Last element is incomplete — keep it in buffer
      buffer = parts.pop() ?? "";

      for (const part of parts) {
        const lines = part.split("\n");
        for (const line of lines) {
          if (!line.startsWith("data: ")) continue;
          const payload = line.slice(6); // strip "data: "

          if (payload.startsWith("[DONE]")) {
            controller.enqueue(
              encoder.encode(
                formatDataStreamChunk("d", {
                  finishReason: "stop",
                  usage: { inputTokens: 0, outputTokens: 0 },
                })
              )
            );
            return;
          }

          if (payload.startsWith("[ERROR] ")) {
            const message = payload.slice(8);
            controller.enqueue(encoder.encode(formatDataStreamChunk("3", message)));
            controller.enqueue(
              encoder.encode(
                formatDataStreamChunk("d", {
                  finishReason: "error",
                  usage: { inputTokens: 0, outputTokens: 0 },
                })
              )
            );
            return;
          }

          if (payload.startsWith("[CHANGES]")) {
            const json = payload.slice(9);
            try {
              const parsed = JSON.parse(json);
              controller.enqueue(encoder.encode(formatDataStreamChunk("2", [parsed])));
            } catch {
              // If JSON parse fails, emit as text
              controller.enqueue(encoder.encode(formatDataStreamChunk("0", payload)));
            }
            continue;
          }

          // Plain text chunk — payload is JSON-encoded by the backend
          try {
            const text = JSON.parse(payload);
            controller.enqueue(encoder.encode(formatDataStreamChunk("0", text)));
          } catch {
            controller.enqueue(encoder.encode(formatDataStreamChunk("0", payload)));
          }
        }
      }
    },

    flush(controller) {
      // Process any remaining buffered data
      if (buffer.trim()) {
        const lines = buffer.split("\n");
        for (const line of lines) {
          if (!line.startsWith("data: ")) continue;
          const payload = line.slice(6);
          if (payload.startsWith("[DONE]")) {
            controller.enqueue(
              encoder.encode(
                formatDataStreamChunk("d", {
                  finishReason: "stop",
                  usage: { inputTokens: 0, outputTokens: 0 },
                })
              )
            );
          } else {
            try {
              const text = JSON.parse(payload);
              controller.enqueue(encoder.encode(formatDataStreamChunk("0", text)));
            } catch {
              controller.enqueue(encoder.encode(formatDataStreamChunk("0", payload)));
            }
          }
        }
      }
    },
  });
}
