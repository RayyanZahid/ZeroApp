export async function GET() {
  return new Response("Proxy disabled", { status: 403 });
}
