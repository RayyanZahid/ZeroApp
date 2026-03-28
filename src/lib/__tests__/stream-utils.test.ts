import { createSSEToDataStreamTransform, formatDataStreamChunk } from "../stream-utils";

const encoder = new TextEncoder();
const decoder = new TextDecoder();

async function transformSSE(input: string): Promise<string> {
  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      controller.enqueue(encoder.encode(input));
      controller.close();
    },
  });

  const transformed = stream.pipeThrough(createSSEToDataStreamTransform());
  const reader = transformed.getReader();
  let result = "";

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    result += decoder.decode(value);
  }

  return result;
}

let passed = 0;
let failed = 0;

function assert(name: string, actual: string, expected: string) {
  if (actual === expected) {
    console.log(`  PASS: ${name}`);
    passed++;
  } else {
    console.error(`  FAIL: ${name}`);
    console.error(`    expected: ${JSON.stringify(expected)}`);
    console.error(`    actual:   ${JSON.stringify(actual)}`);
    failed++;
  }
}

async function run() {
  console.log("Testing stream-utils...\n");

  // Test 1: Plain text
  const t1 = await transformSSE("data: hello\n\n");
  assert("plain text", t1, '0:"hello"\n');

  // Test 2: CHANGES event
  const t2 = await transformSSE('data: [CHANGES]{"ids":["abc"]}\n\n');
  assert("CHANGES event", t2, '2:[{"ids":["abc"]}]\n');

  // Test 3: ERROR event
  const t3 = await transformSSE("data: [ERROR] something broke\n\n");
  assert(
    "ERROR event",
    t3,
    '3:"something broke"\n' +
      'd:{"finishReason":"error","usage":{"inputTokens":0,"outputTokens":0}}\n'
  );

  // Test 4: DONE event
  const t4 = await transformSSE("data: [DONE]\n\n");
  assert(
    "DONE event",
    t4,
    'd:{"finishReason":"stop","usage":{"inputTokens":0,"outputTokens":0}}\n'
  );

  // Test 5: Multi-chunk sequence
  const t5 = await transformSSE(
    "data: Hello\n\ndata: world\n\ndata: [CHANGES]{\"x\":1}\n\ndata: [DONE]\n\n"
  );
  assert(
    "multi-chunk sequence",
    t5,
    '0:"Hello"\n0:"world"\n2:[{"x":1}]\nd:{"finishReason":"stop","usage":{"inputTokens":0,"outputTokens":0}}\n'
  );

  // Test formatDataStreamChunk
  const c1 = formatDataStreamChunk("0", "hello");
  assert("formatDataStreamChunk", c1, '0:"hello"\n');

  console.log(`\n${passed} passed, ${failed} failed`);
  if (failed > 0) process.exit(1);
}

run();
