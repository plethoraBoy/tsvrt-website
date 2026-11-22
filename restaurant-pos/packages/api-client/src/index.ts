import { createUuid } from "@restaurant-pos/business-logic";
import { API_ROUTES, DEFAULT_API_BASE_URL } from "@restaurant-pos/configuration";

export interface TokenPair {
  accessToken: string;
  refreshToken: string;
  expiresAt?: string;
}

export interface TokenStorage {
  getTokens(): TokenPair | null;
  setTokens(tokens: TokenPair): void;
  clear(): void;
}

export class MemoryTokenStorage implements TokenStorage {
  private tokens: TokenPair | null = null;
  getTokens(): TokenPair | null {
    return this.tokens;
  }
  setTokens(tokens: TokenPair): void {
    this.tokens = tokens;
  }
  clear(): void {
    this.tokens = null;
  }
}

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly payload: unknown
  ) {
    super(message);
    this.name = "ApiError";
  }
}

export interface ApiClientOptions {
  baseUrl?: string;
  storage: TokenStorage;
  fetchImpl?: typeof fetch;
  onUnauthorized?: () => void;
  idempotencyKeyFactory?: () => string;
}

type RequestOptions = Omit<RequestInit, "body"> & {
  body?: unknown;
  skipAuth?: boolean;
  retryOnUnauthorized?: boolean;
};

export class ApiClient {
  private baseUrl: string;
  private readonly fetchImpl: typeof fetch;
  private readonly idempotencyKeyFactory: () => string;
  private refreshPromise: Promise<TokenPair | null> | null = null;

  constructor(private readonly options: ApiClientOptions) {
    this.baseUrl = (options.baseUrl ?? DEFAULT_API_BASE_URL).replace(/\/$/, "");
    this.fetchImpl = options.fetchImpl ?? globalThis.fetch.bind(globalThis);
    this.idempotencyKeyFactory = options.idempotencyKeyFactory ?? createUuid;
  }

  getBaseUrl(): string {
    return this.baseUrl;
  }

  /** Switch the backend at runtime (e.g. after LAN discovery on a new WiFi network). */
  setBaseUrl(baseUrl: string): void {
    this.baseUrl = baseUrl.replace(/\/$/, "");
  }

  async request<T>(path: string, options: RequestOptions = {}): Promise<T> {
    const response = await this.rawRequest(path, options);
    const payload = await this.parse(response);

    if (!response.ok) {
      if (response.status === 401 && options.retryOnUnauthorized !== false && !options.skipAuth) {
        const refreshed = await this.refresh();
        if (refreshed) return this.request<T>(path, { ...options, retryOnUnauthorized: false });
        this.options.onUnauthorized?.();
      }
      const message =
        typeof payload === "object" && payload !== null && "message" in payload
          ? String((payload as { message: unknown }).message)
          : `API request failed with status ${response.status}`;
      throw new ApiError(message, response.status, payload);
    }

    return payload as T;
  }

  get<T>(path: string, options?: RequestOptions): Promise<T> {
    return this.request<T>(path, { ...options, method: "GET" });
  }

  post<T>(path: string, body?: unknown, options?: RequestOptions): Promise<T> {
    return this.request<T>(path, { ...options, method: "POST", body });
  }

  patch<T>(path: string, body?: unknown, options?: RequestOptions): Promise<T> {
    return this.request<T>(path, { ...options, method: "PATCH", body });
  }

  delete<T>(path: string, options?: RequestOptions): Promise<T> {
    return this.request<T>(path, { ...options, method: "DELETE" });
  }

  async refresh(): Promise<TokenPair | null> {
    if (this.refreshPromise) return this.refreshPromise;
    const current = this.options.storage.getTokens();
    if (!current?.refreshToken) return null;

    this.refreshPromise = (async () => {
      try {
        const response = await this.rawRequest(API_ROUTES.auth.refresh, {
          method: "POST",
          body: { refreshToken: current.refreshToken },
          skipAuth: true,
          retryOnUnauthorized: false
        });
        const payload = await this.parse(response);
        if (!response.ok) throw new ApiError("Refresh failed", response.status, payload);
        const tokens = payload as TokenPair;
        this.options.storage.setTokens(tokens);
        return tokens;
      } catch {
        this.options.storage.clear();
        this.options.onUnauthorized?.();
        return null;
      } finally {
        this.refreshPromise = null;
      }
    })();

    return this.refreshPromise;
  }

  private rawRequest(path: string, options: RequestOptions): Promise<Response> {
    const url = path.startsWith("http") ? path : `${this.baseUrl}${path.startsWith("/") ? path : `/${path}`}`;
    const headers = new Headers(options.headers);
    const isForm = options.body instanceof FormData;
    if (!isForm && options.body !== undefined && !headers.has("Content-Type")) {
      headers.set("Content-Type", "application/json");
    }
    if (!options.skipAuth) {
      const token = this.options.storage.getTokens()?.accessToken;
      if (token) headers.set("Authorization", `Bearer ${token}`);
    }
    const method = (options.method ?? "GET").toUpperCase();
    if (!["GET", "HEAD", "OPTIONS"].includes(method) && !headers.has("Idempotency-Key")) {
      headers.set("Idempotency-Key", this.idempotencyKeyFactory());
    }

    return this.fetchImpl(url, {
      ...options,
      headers,
      method,
      body: options.body === undefined ? undefined : isForm ? (options.body as FormData) : JSON.stringify(options.body)
    });
  }

  private async parse(response: Response): Promise<unknown> {
    const text = await response.text();
    if (!text) return null;
    try {
      return JSON.parse(text) as unknown;
    } catch {
      return text;
    }
  }
}

export function createApiClient(options: ApiClientOptions): ApiClient {
  return new ApiClient(options);
}
