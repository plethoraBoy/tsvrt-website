import { NextResponse } from "next/server";
import { isControlEnabled, stopBackend } from "@/lib/server-control";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST() {
  if (!isControlEnabled()) {
    return NextResponse.json({ error: "Server control is disabled in production." }, { status: 403 });
  }
  const result = await stopBackend();
  return NextResponse.json(result, { status: result.success ? 200 : 400 });
}
