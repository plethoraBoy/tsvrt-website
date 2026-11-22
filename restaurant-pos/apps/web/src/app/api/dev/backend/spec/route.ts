import { NextResponse } from "next/server";
import { backendUrl, isControlEnabled } from "@/lib/server-control";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Proxy the backend Swagger document so the API explorer can list every endpoint. */
export async function GET() {
  if (!isControlEnabled()) {
    return NextResponse.json({ error: "Server control is disabled in production." }, { status: 403 });
  }
  try {
    const response = await fetch(`${backendUrl}/docs-json`, {
      signal: AbortSignal.timeout(4000),
      cache: "no-store",
    });
    if (!response.ok) {
      return NextResponse.json(
        { error: `Swagger document unavailable (${response.status})` },
        { status: 503 },
      );
    }
    const document = (await response.json()) as { paths?: unknown; info?: unknown };
    return NextResponse.json({ paths: document.paths ?? {}, info: document.info ?? null });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Could not load the Swagger document." },
      { status: 503 },
    );
  }
}
