import { NextResponse } from "next/server";
import { cacheSet, cacheList, cacheDelete, cacheClear } from "@/engine/cache";

export async function POST(req: Request) {
  try {
    const { prompt, html, title, toolType } = await req.json();
    if (!prompt || !html) {
      return NextResponse.json({ error: "Missing prompt or html" }, { status: 400 });
    }
    cacheSet(prompt, html, title || "Tool", toolType || "unknown");
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("Cache save error:", err);
    return NextResponse.json({ error: "Failed to save" }, { status: 500 });
  }
}

export async function GET() {
  return NextResponse.json(cacheList());
}

export async function DELETE(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const prompt = searchParams.get("prompt");
    const all = searchParams.get("all");

    if (all === "true") {
      cacheClear();
      return NextResponse.json({ ok: true, message: "Cache cleared" });
    }

    if (!prompt) {
      return NextResponse.json({ error: "Missing prompt param" }, { status: 400 });
    }

    const deleted = cacheDelete(prompt);
    return NextResponse.json({ ok: deleted });
  } catch (err) {
    console.error("Cache delete error:", err);
    return NextResponse.json({ error: "Failed to delete" }, { status: 500 });
  }
}
