import { API_ROUTES } from "@restaurant-pos/configuration";
import { ApiClient, type TokenPair, type TokenStorage } from "@restaurant-pos/api-client";
import { resolveLocale, translate, type Locale } from "@restaurant-pos/shared";
import type { SerializedOfflineOperation, SyncStatusView } from "../shared/contract";
import { OfflineQueue } from "./queue";

export interface SyncServiceOptions {
  queue: OfflineQueue;
  apiBaseUrl: string;
  intervalMs?: number;
  locale?: Locale;
  isOnline: () => boolean;
  tokenProvider: () => TokenPair | null;
  setTokens: (tokens: TokenPair) => void;
  clearTokens: () => void;
  onStatus: (status: SyncStatusView) => void;
}

interface MappedRequest {
  method: "POST" | "PATCH" | "PUT";
  path: string;
  body: unknown;
}

function mapOperation(operation: SerializedOfflineOperation): MappedRequest {
  const payload = (operation.payload ?? {}) as Record<string, unknown>;

  switch (operation.type) {
    case "CREATE_ORDER":
      return { method: "POST", path: API_ROUTES.orders, body: payload };
    case "RECORD_PAYMENT":
      return { method: "POST", path: API_ROUTES.payments, body: payload };
    case "UPDATE_KITCHEN_STATUS": {
      const ticketId = String(payload.ticketId ?? "");
      if (ticketId) {
        return {
          method: "PATCH",
          path: `${API_ROUTES.kitchen}/${encodeURIComponent(ticketId)}`,
          body: { status: payload.status }
        };
      }

      const orderId = String(payload.orderId ?? "");
      return {
        method: "PATCH",
        path: `${API_ROUTES.orders}/${encodeURIComponent(orderId)}/status`,
        body: {
          status: payload.status,
          ...(payload.reason ? { reason: payload.reason } : {})
        }
      };
    }
    case "UPDATE_TABLE": {
      const tableId = String(payload.tableId ?? "");
      return {
        method: "PUT",
        path: `${API_ROUTES.floors}/tables/${encodeURIComponent(tableId)}`,
        body: {
          status: payload.status,
          ...(payload.orderId ? { orderId: payload.orderId } : {})
        }
      };
    }
    case "STOCK_ADJUSTMENT":
      return {
        method: "POST",
        path: `${API_ROUTES.inventory}/adjust`,
        body: { ...payload, idempotencyKey: operation.idempotencyKey }
      };
  }
}

function messageFromError(_error: unknown, locale: Locale): string {
  return translate(locale, "desktop.sync.unknownError");
}

/** Polls for queued operations and flushes them with credentialed API calls. */
export class SyncService {
  private timer: NodeJS.Timeout | null = null;
  private inFlight: Promise<SyncStatusView> | null = null;
  private readonly api: ApiClient;
  private locale: Locale;

  constructor(private readonly options: SyncServiceOptions) {
    this.locale = resolveLocale(options.locale);
    const storage: TokenStorage = {
      getTokens: () => options.tokenProvider(),
      setTokens: (tokens) => options.setTokens(tokens),
      clear: () => options.clearTokens()
    };
    this.api = new ApiClient({
      baseUrl: options.apiBaseUrl,
      storage,
      onUnauthorized: () => options.clearTokens()
    });
  }

  setLocale(locale: Locale): void {
    this.locale = resolveLocale(locale);
  }

  start(): void {
    if (this.timer) return;
    const interval = this.options.intervalMs ?? 15_000;
    this.timer = setInterval(() => {
      void this.flush();
    }, interval);
    if (typeof this.timer.unref === "function") this.timer.unref();
  }

  stop(): void {
    if (this.timer) clearInterval(this.timer);
    this.timer = null;
  }

  status(): SyncStatusView {
    return this.options.queue.getSyncStatus(this.options.isOnline());
  }

  private emit(): void {
    this.options.onStatus(this.status());
  }

  trigger(): Promise<SyncStatusView> {
    return this.flush();
  }

  flush(): Promise<SyncStatusView> {
    if (this.inFlight) return this.inFlight;

    if (!this.options.isOnline()) {
      this.emit();
      return Promise.resolve(this.status());
    }

    const task = (async () => {
      const due = this.options.queue.dueOperations();
      for (const operation of due) {
        try {
          const request = mapOperation(operation);
          this.options.queue.markSyncing(operation.id);
          await this.api.request(request.path, {
            method: request.method,
            body: request.body,
            headers: { "Idempotency-Key": operation.idempotencyKey }
          });
          this.options.queue.markSynced(operation.id);
        } catch (error) {
          this.options.queue.markFailed(operation.id, messageFromError(error, this.locale));
        }
      }
      return this.status();
    })();

    this.inFlight = task.finally(() => {
      this.inFlight = null;
      this.emit();
    });

    return this.inFlight;
  }
}
