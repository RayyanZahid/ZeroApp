import { NextResponse } from "next/server";
import { classifyIntent } from "@/engine/classifier";
import { cacheGet } from "@/engine/cache";

export async function POST(req: Request) {
  try {
    const { prompt, context } = await req.json();

    // Check cache first — instant return if we've generated this before
    const cached = cacheGet(prompt);
    if (cached) {
      console.log(`[cache hit] "${prompt}" → ${cached.toolType}`);
      return NextResponse.json({
        mode: "create",
        toolType: cached.toolType,
        displayTitle: cached.title,
        params: {},
        html: cached.html,
      });
    }

    const result = await classifyIntent(prompt, context);
    return NextResponse.json(result);
  } catch (err) {
    console.error("Classification error:", err);
    return NextResponse.json(
      { mode: "create", toolType: "unknown", params: {}, displayTitle: "Tool", error: true },
      { status: 500 }
    );
  }
}
