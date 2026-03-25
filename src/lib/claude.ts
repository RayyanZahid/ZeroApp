/**
 * Claude Subscription Client — Agent SDK Edition
 *
 * Uses @anthropic-ai/claude-agent-sdk to call Claude models
 * authenticated via your Claude Max/Pro subscription. No API key needed.
 *
 * Prerequisites:
 *   1. Install:   npm install @anthropic-ai/claude-agent-sdk
 *   2. Auth:      claude login  (or export CLAUDE_CODE_OAUTH_TOKEN=...)
 *
 * Usage:
 *   import { claude, claudeJSON, claudeStream } from "@/lib/claude";
 *
 *   const answer = await claude("What is 2+2?");
 *   const data = await claudeJSON<{ x: number }>("Return JSON: {x: 1}", { model: "haiku" });
 *   const stream = claudeStream("Write a poem", { model: "sonnet" });
 *
 * Models: "haiku" | "sonnet" | "opus" (defaults to "sonnet")
 */

import { query } from "@anthropic-ai/claude-agent-sdk";

interface ClaudeOptions {
  model?: "haiku" | "sonnet" | "opus";
  systemPrompt?: string;
  maxTurns?: number;
}

/**
 * Query Claude and return the full text response.
 */
export async function claude(
  prompt: string,
  options: ClaudeOptions = {}
): Promise<string> {
  const { model = "sonnet", systemPrompt, maxTurns = 1 } = options;

  const fullPrompt = systemPrompt ? `${systemPrompt}\n\n${prompt}` : prompt;
  const texts: string[] = [];

  for await (const msg of query({
    prompt: fullPrompt,
    options: { model, maxTurns },
  })) {
    if (msg.type === "assistant") {
      for (const block of msg.message.content) {
        if (block.type === "text") texts.push(block.text);
      }
    }
  }

  return texts.join("");
}

/**
 * Query Claude and parse the response as JSON.
 * Handles markdown code fences that Claude sometimes wraps JSON in.
 */
export async function claudeJSON<T = unknown>(
  prompt: string,
  options: ClaudeOptions = {}
): Promise<T> {
  const raw = await claude(prompt, options);

  const jsonMatch = raw.match(/\{[\s\S]*\}/);
  if (!jsonMatch) {
    throw new Error(`No JSON in Claude response: ${raw.substring(0, 200)}`);
  }

  return JSON.parse(jsonMatch[0]) as T;
}

/**
 * Query Claude and return a ReadableStream of text chunks.
 * Useful for streaming HTTP responses.
 */
export function claudeStream(
  prompt: string,
  options: ClaudeOptions = {}
): ReadableStream<Uint8Array> {
  const { model = "sonnet", systemPrompt, maxTurns = 1 } = options;
  const fullPrompt = systemPrompt ? `${systemPrompt}\n\n${prompt}` : prompt;
  const encoder = new TextEncoder();

  return new ReadableStream({
    async start(controller) {
      try {
        for await (const msg of query({
          prompt: fullPrompt,
          options: { model, maxTurns },
        })) {
          if (msg.type === "assistant") {
            for (const block of msg.message.content) {
              if (block.type === "text") {
                controller.enqueue(encoder.encode(block.text));
              }
            }
          }
        }
        controller.close();
      } catch (err) {
        controller.error(err);
      }
    },
  });
}
