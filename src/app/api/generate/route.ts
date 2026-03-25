import { generateToolStream } from "@/engine/generator";

export async function POST(req: Request) {
  try {
    const { prompt, context } = await req.json();
    const contextHint = context && Object.keys(context).length > 0
      ? `\n\nThe user has this context available: ${JSON.stringify(Object.keys(context))}. The tool will receive it via window.__ZERO_CONTEXT__.`
      : "";
    const stream = generateToolStream(prompt + contextHint);

    return new Response(stream, {
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
        "Transfer-Encoding": "chunked",
      },
    });
  } catch (err) {
    console.error("Generation error:", err);
    return new Response("Generation failed", { status: 500 });
  }
}
