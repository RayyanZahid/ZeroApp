import { claudeJSON } from "@/lib/claude";
import { CLASSIFY_PROMPT } from "@/lib/prompts";
import { skeletonRegistry } from "./skeletons";

export interface Classification {
  mode: "create" | "chain" | "embed";
  toolType: string;
  params: Record<string, unknown>;
  displayTitle: string;
  html?: string;
}

interface ContextSummary {
  hasImage?: boolean;
  hasText?: boolean;
  hasUrl?: boolean;
  hasData?: boolean;
  activeToolType?: string;
}

export async function classifyIntent(
  prompt: string,
  context?: ContextSummary
): Promise<Classification> {
  const contextHint = context
    ? `\n\nCurrent context: ${JSON.stringify(context)}`
    : "\n\nNo active tool or context.";

  const classification = await claudeJSON<Classification>(
    `User request: ${prompt}${contextHint}`,
    { model: "haiku", systemPrompt: CLASSIFY_PROMPT }
  );

  // If no mode was returned, infer it
  if (!classification.mode) {
    classification.mode = context?.activeToolType ? "chain" : "create";
  }

  // Look up skeleton
  const skeletonFn = skeletonRegistry[classification.toolType];
  if (skeletonFn) {
    classification.html = skeletonFn(classification.params);
  }

  return classification;
}
