interface ErrorLike {
  response?: { data?: unknown };
  message?: unknown;
}

/** Best-effort extraction of an API error message for inline mutation errors. */
export function apiErrorMessage(error: unknown, fallback: string): string {
  if (!error || typeof error !== "object") return fallback;
  const candidate = error as ErrorLike;
  const data = candidate.response?.data;
  if (typeof data === "string" && data.trim()) return data;
  if (data && typeof data === "object") {
    const body = data as { message?: unknown; error?: unknown };
    const message = Array.isArray(body.message) ? body.message[0] : body.message;
    if (typeof message === "string" && message.trim()) return message;
    if (typeof body.error === "string" && body.error.trim()) return body.error;
  }
  if (typeof candidate.message === "string" && candidate.message.trim()) return candidate.message;
  return fallback;
}
