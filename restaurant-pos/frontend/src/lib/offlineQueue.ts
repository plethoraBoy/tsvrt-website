import type { BackendOrderBody } from "@restaurant-pos/pos-core";

const KEY = "pos_offline_queue";

export interface QueuedOrder {
  body: BackendOrderBody;
  idempotencyKey: string;
  queuedAt: number;
}

/** Accept the new envelope and the legacy flat body for backwards compatibility. */
function normalize(value: unknown): QueuedOrder | null {
  if (!value || typeof value !== "object") return null;
  const record = value as Record<string, unknown>;
  const body = (record.body ?? record) as BackendOrderBody;
  const idempotencyKey = record.idempotencyKey;
  if (!body || !Array.isArray(body.items) || typeof idempotencyKey !== "string") return null;
  return {
    body,
    idempotencyKey,
    queuedAt: typeof record.queuedAt === "number" ? record.queuedAt : Date.now(),
  };
}

export function enqueue(order: { body: BackendOrderBody; idempotencyKey: string }): void {
  const raw = readRaw();
  raw.push({ ...order, queuedAt: Date.now() });
  localStorage.setItem(KEY, JSON.stringify(raw));
}

function readRaw(): QueuedOrder[] {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(KEY) || "[]");
    return Array.isArray(parsed)
      ? parsed.map(normalize).filter((entry): entry is QueuedOrder => entry !== null)
      : [];
  } catch {
    return [];
  }
}

export function getQueue(): QueuedOrder[] {
  return readRaw();
}

export function clearQueue(): void {
  localStorage.removeItem(KEY);
}

export async function syncQueue(
  apiPost: (body: BackendOrderBody, idempotencyKey: string) => Promise<unknown>,
): Promise<void> {
  const remaining: QueuedOrder[] = [];
  for (const entry of getQueue()) {
    try {
      await apiPost(entry.body, entry.idempotencyKey);
    } catch {
      remaining.push(entry);
    }
  }
  if (remaining.length) {
    localStorage.setItem(KEY, JSON.stringify(remaining));
  } else {
    clearQueue();
  }
}
