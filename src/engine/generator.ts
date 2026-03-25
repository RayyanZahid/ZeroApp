import { claudeStream } from "@/lib/claude";
import { GENERATE_PROMPT, AUGMENT_PROMPT } from "@/lib/prompts";

export function generateToolStream(prompt: string): ReadableStream<Uint8Array> {
  return claudeStream(`Create this tool: ${prompt}`, {
    model: "sonnet",
    systemPrompt: GENERATE_PROMPT,
  });
}

export function augmentToolStream(existingHtml: string, request: string, context?: Record<string, unknown>): ReadableStream<Uint8Array> {
  const contextBlock = context && Object.keys(context).length > 0
    ? `\n\nAVAILABLE CONTEXT FROM TOOL:\n${JSON.stringify(context, null, 2)}`
    : "";
  return claudeStream(
    `EXISTING TOOL HTML:\n\`\`\`html\n${existingHtml}\n\`\`\`${contextBlock}\n\nUSER REQUEST: Add this capability: ${request}`,
    { model: "sonnet", systemPrompt: AUGMENT_PROMPT }
  );
}
