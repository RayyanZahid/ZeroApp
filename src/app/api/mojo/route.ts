import { NextResponse } from "next/server";
import { backendFetch } from "@/lib/backend";

export async function GET() {
  const res = await backendFetch("/api/mojo");
  const data = await res.json();
  return NextResponse.json(data, { status: res.status });
}
