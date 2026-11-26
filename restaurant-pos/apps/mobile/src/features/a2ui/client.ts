/**
 * Minimal A2UI protocol client for the Travel A2UI quickstart server.
 * It connects over HTTP/SSE and returns the raw A2UI messages; rendering them
 * requires an A2UI renderer for the target platform.
 */

export interface A2uiMeta {
  catalogId: string;
  [key: string]: unknown;
}

export interface A2uiEvent {
  type: string;
  [key: string]: unknown;
}

function trimBase(url: string): string {
  return url.trim().replace(/\/+$/, "");
}

export async function checkA2uiHealth(baseUrl: string): Promise<boolean> {
  const response = await fetch(`${trimBase(baseUrl)}/api/healthz`, {
    headers: { Accept: "application/json" },
  });
  if (!response.ok) return false;
  const body = (await response.json()) as { ok?: boolean };
  return body.ok === true;
}

export async function getA2uiMeta(baseUrl: string): Promise<A2uiMeta> {
  const response = await fetch(`${trimBase(baseUrl)}/api/meta`, {
    headers: { Accept: "application/json" },
  });
  if (!response.ok) throw new Error(`A2UI meta failed (${response.status})`);
  const body = (await response.json()) as A2uiMeta;
  if (!body.catalogId) throw new Error("A2UI meta did not include a catalogId");
  return body;
}

async function readSse(response: Response): Promise<string> {
  if (!response.body || typeof response.body.getReader !== "function") {
    return response.text();
  }
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let text = "";
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    text += decoder.decode(value, { stream: true });
  }
  text += decoder.decode();
  return text;
}

export function parseA2uiSse(text: string): A2uiEvent[] {
  const events: A2uiEvent[] = [];
  for (const block of text.split(/\r?\n\r?\n/)) {
    const data = block
      .split(/\r?\n/)
      .filter((line) => line.startsWith("data:"))
      .map((line) => line.slice(5).trim())
      .join("\n");
    if (!data) continue;
    try {
      const parsed = JSON.parse(data) as A2uiEvent;
      if (parsed && typeof parsed.type === "string") events.push(parsed);
    } catch {
      // Ignore malformed keep-alive fragments; the server sends complete JSON.
    }
  }
  return events;
}

export async function sendA2uiPrompt(input: {
  baseUrl: string;
  apiKey: string;
  catalogId: string;
  message: string;
  sessionId: string;
}): Promise<A2uiEvent[]> {
  const response = await fetch(`${trimBase(input.baseUrl)}/api/chat`, {
    method: "POST",
    headers: {
      Accept: "text/event-stream",
      "Content-Type": "application/json",
      "x-goog-api-key": input.apiKey,
    },
    body: JSON.stringify({
      sessionId: input.sessionId,
      message: input.message,
      a2ui: [],
      metadata: {
        a2uiRendererCapabilities: {
          "1.0": { supportedCatalogIds: [input.catalogId] },
        },
        a2uiRendererDataModel: { version: "1.0", surfaces: {} },
      },
      surfaces: [],
      surface: "inline",
      client: { today: new Date().toISOString().slice(0, 10), locale: "en" },
    }),
  });
  if (!response.ok) {
    const detail = await response.text().catch(() => "");
    throw new Error(`A2UI chat failed (${response.status})${detail ? `: ${detail.slice(0, 160)}` : ""}`);
  }
  return parseA2uiSse(await readSse(response));
}
