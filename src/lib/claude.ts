/**
 * Claude LLM Client — AWS Bedrock Edition
 *
 * Uses @anthropic-ai/bedrock-sdk to call Claude models via AWS Bedrock.
 * Supports true token-by-token streaming.
 *
 * Prerequisites:
 *   1. Install:   npm install @anthropic-ai/bedrock-sdk
 *   2. Set env:   AWS_ACCESS_KEY_ID, AWS_SECRET_ACCESS_KEY, AWS_REGION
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

import AnthropicBedrock from "@anthropic-ai/bedrock-sdk";
import { getAwsConfig } from "./env";

let _client: AnthropicBedrock | null = null;
function getClient(): AnthropicBedrock {
  if (!_client) {
    const aws = getAwsConfig();
    _client = new AnthropicBedrock({
      awsAccessKey: aws.accessKey,
      awsSecretKey: aws.secretKey,
      awsSessionToken: aws.sessionToken,
      awsRegion: aws.region,
    });
  }
  return _client;
}

const MODEL_MAP: Record<string, string> = {
  haiku: process.env.BEDROCK_HAIKU_MODEL || "us.anthropic.claude-haiku-4-5-20251001-v1:0",
  sonnet: process.env.BEDROCK_SONNET_MODEL || "us.anthropic.claude-sonnet-4-6",
  opus: process.env.BEDROCK_OPUS_MODEL || "us.anthropic.claude-opus-4-6-v1",
};

interface ClaudeOptions {
  model?: "haiku" | "sonnet" | "opus";
  systemPrompt?: string;
  maxTokens?: number;
}

function resolveModel(model: string = "sonnet"): string {
  return MODEL_MAP[model] || MODEL_MAP.sonnet;
}

/**
 * Query Claude and return the full text response.
 */
export async function claude(
  prompt: string,
  options: ClaudeOptions = {}
): Promise<string> {
  const { model = "sonnet", systemPrompt, maxTokens = 8192 } = options;

  const response = await getClient().messages.create({
    model: resolveModel(model),
    max_tokens: maxTokens,
    ...(systemPrompt ? { system: systemPrompt } : {}),
    messages: [{ role: "user", content: prompt }],
  });

  return response.content
    .filter((block) => block.type === "text")
    .map((block) => ("text" in block ? block.text : ""))
    .join("");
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
 * True token-by-token streaming via Bedrock.
 */
export function claudeStream(
  prompt: string,
  options: ClaudeOptions = {}
): ReadableStream<Uint8Array> {
  const { model = "sonnet", systemPrompt, maxTokens = 16384 } = options;
  const encoder = new TextEncoder();

  return new ReadableStream({
    async start(controller) {
      try {
        const stream = getClient().messages.stream({
          model: resolveModel(model),
          max_tokens: maxTokens,
          ...(systemPrompt ? { system: systemPrompt } : {}),
          messages: [{ role: "user", content: prompt }],
        });

        for await (const event of stream) {
          if (
            event.type === "content_block_delta" &&
            event.delta.type === "text_delta"
          ) {
            controller.enqueue(encoder.encode(event.delta.text));
          }
        }
        controller.close();
      } catch (err) {
        controller.error(err);
      }
    },
  });
}
