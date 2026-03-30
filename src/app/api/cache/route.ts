export async function GET() {
  return new Response("Endpoint disabled", { status: 403 });
}

export async function POST() {
  return new Response("Endpoint disabled", { status: 403 });
}

export async function DELETE() {
  return new Response("Endpoint disabled", { status: 403 });
}
