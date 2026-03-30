import { NextResponse } from "next/server";
import { backendFetch } from "@/lib/backend";

export async function POST() {
  if (process.env.NODE_ENV === "production") {
    return NextResponse.json({ detail: "Reset disabled in production" }, { status: 403 });
  }
  const res = await backendFetch("/api/mojo/reset", { method: "POST" });
  const data = await res.json();
  return NextResponse.json(data, { status: res.status });
}
