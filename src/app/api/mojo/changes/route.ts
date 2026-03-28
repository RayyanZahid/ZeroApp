import { NextRequest, NextResponse } from "next/server";
import { backendFetch } from "@/lib/backend";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const pending = searchParams.get("pending");
  const qs = pending ? `?pending=${pending}` : "";
  const res = await backendFetch(`/api/changes${qs}`, { method: "GET" });
  const data = await res.json();
  return NextResponse.json(data, { status: res.status });
}
