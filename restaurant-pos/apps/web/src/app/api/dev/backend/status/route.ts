import { NextResponse } from "next/server";
import { getStatus, isControlEnabled } from "@/lib/server-control";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  if (!isControlEnabled()) {
    return NextResponse.json({ error: "Server control is disabled in production." }, { status: 403 });
  }
  return NextResponse.json(await getStatus());
}
