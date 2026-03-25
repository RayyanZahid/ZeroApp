import { augmentToolStream } from "@/engine/generator";

export async function POST(req: Request) {
  try {
    const { existingHtml, prompt, context } = await req.json();
    const stream = augmentToolStream(existingHtml, prompt, context);

    return new Response(stream, {
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
        "Transfer-Encoding": "chunked",
      },
    });
  } catch (err) {
    console.error("Augment error:", err);
    return new Response("Augment failed", { status: 500 });
  }
}
