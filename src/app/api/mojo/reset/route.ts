import { NextResponse } from "next/server";
import { backendFetch } from "@/lib/backend";

export async function POST() {
  const res = await backendFetch("/api/mojo/reset", { method: "POST" });
  const data = await res.json();
  return NextResponse.json(data, { status: res.status });
}
