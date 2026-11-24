import axios, { type InternalAxiosRequestConfig } from "axios";
import { refreshSocketAuth } from "./socket";
import { useAuthStore } from "../store/authStore";

const api = axios.create({ baseURL: "/api" });

interface RetryableConfig extends InternalAxiosRequestConfig {
  _retry?: boolean;
}

/** Public auth calls must never trigger the protected-session refresh flow. */
const PUBLIC_AUTH_PATHS = [
  "/auth/login",
  "/auth/refresh",
  "/auth/password-reset/request",
  "/auth/password-reset/confirm",
];

let refreshPromise: Promise<string> | null = null;
let signOutHandled = false;

function isPublicAuthPath(url: string | undefined): boolean {
  if (!url) return false;
  const path = url.split("?")[0];
  return PUBLIC_AUTH_PATHS.some((candidate) => path === candidate || path.endsWith(candidate));
}

function refreshAccessToken(): Promise<string> {
  if (!refreshPromise) {
    refreshPromise = (async () => {
      const refreshToken = localStorage.getItem("refreshToken");
      if (!refreshToken) throw new Error("Missing refresh token");
      const response = await axios.post("/api/auth/refresh", { refreshToken });
      const accessToken = response.data.accessToken as string | undefined;
      const nextRefreshToken = response.data.refreshToken as string | undefined;
      if (!accessToken || !nextRefreshToken) throw new Error("Invalid refresh response");
      useAuthStore.getState().setTokens(accessToken, nextRefreshToken);
      refreshSocketAuth();
      return accessToken;
    })().finally(() => {
      refreshPromise = null;
    });
  }
  return refreshPromise;
}

function signOutAndRedirect(): void {
  if (signOutHandled) return;
  signOutHandled = true;
  // Coalesce 401s that arrive in the same tick, but allow a later, separate
  // failure to sign out again if navigation has not happened yet.
  Promise.resolve().then(() => {
    signOutHandled = false;
  });
  useAuthStore.getState().logout();
  if (typeof window === "undefined") return;
  const locale = window.location.pathname.split("/")[1] || "en";
  window.location.replace(`/${locale}/login`);
}

api.interceptors.request.use((config) => {
  const token = localStorage.getItem("accessToken");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const config = error.config as RetryableConfig | undefined;
    if (error.response?.status === 401 && config && !config._retry && !isPublicAuthPath(config.url)) {
      if (!localStorage.getItem("refreshToken")) {
        signOutAndRedirect();
      } else {
        try {
          const accessToken = await refreshAccessToken();
          config._retry = true;
          config.headers.Authorization = `Bearer ${accessToken}`;
          return api(config);
        } catch {
          signOutAndRedirect();
        }
      }
    }
    return Promise.reject(error);
  }
);

export default api;

/* -------------------------------------------------------------------------- */
/* Scoped theme configuration (backed by the existing Settings API)            */
/* -------------------------------------------------------------------------- */

export type ThemeConfigScope = "global" | "module" | "page" | "component";

export interface ThemeConfigSelector {
  scope: ThemeConfigScope;
  moduleId?: string;
  pageKey?: string;
  componentId?: string;
}

export interface ThemeConfigEnvelope {
  key: string;
  scope: ThemeConfigScope;
  value: Record<string, unknown>;
  version: number;
  updatedAt: string;
}

export interface ThemeConfigLayers {
  global: ThemeConfigEnvelope | null;
  module: ThemeConfigEnvelope | null;
  page: ThemeConfigEnvelope | null;
  component: ThemeConfigEnvelope | null;
  /** Effective config with the selected scope excluded (the edit baseline). */
  inherited: Record<string, unknown>;
  /** `dot.path -> scope` for the effective config. */
  sources: Record<string, string>;
  keys: Record<ThemeConfigScope, string>;
}

export interface ThemeConfigResult {
  effective: Record<string, unknown>;
  layers: ThemeConfigLayers;
}

export interface ThemeConfigWriteInput extends ThemeConfigSelector {
  /** Partial config patch; `null` values delete keys. */
  value: Record<string, unknown>;
  /** Reject the write when the stored version differs (optimistic concurrency). */
  expectedVersion?: number;
}

/** Mirrors the backend namespace builder exactly. */
export function themeConfigScopeKey(selector: ThemeConfigSelector): string {
  switch (selector.scope) {
    case "global":
      return "theme:global";
    case "module":
      return `theme:module:${selector.moduleId}`;
    case "page":
      return `theme:page:${selector.pageKey}`;
    case "component":
      return `theme:component:${selector.pageKey}:${selector.componentId}`;
  }
}

function themeConfigParams(selector: ThemeConfigSelector): Record<string, string> {
  const params: Record<string, string> = { scope: selector.scope };
  if (selector.moduleId) params.moduleId = selector.moduleId;
  if (selector.pageKey) params.pageKey = selector.pageKey;
  if (selector.componentId) params.componentId = selector.componentId;
  return params;
}

/** GET /api/settings/theme-config — effective config plus its source layers. */
export async function fetchThemeConfig(selector: ThemeConfigSelector): Promise<ThemeConfigResult> {
  const response = await api.get<ThemeConfigResult>("/settings/theme-config", {
    params: themeConfigParams(selector),
  });
  return response.data;
}

/** PUT /api/settings/theme-config — write only the selected scope's row. */
export async function saveThemeConfig(input: ThemeConfigWriteInput): Promise<ThemeConfigEnvelope> {
  const { scope, moduleId, pageKey, componentId, value, expectedVersion } = input;
  const body: Record<string, unknown> = { scope, value };
  if (moduleId) body.moduleId = moduleId;
  if (pageKey) body.pageKey = pageKey;
  if (componentId) body.componentId = componentId;
  if (expectedVersion !== undefined) body.expectedVersion = expectedVersion;
  const response = await api.put<ThemeConfigEnvelope>("/settings/theme-config", body);
  return response.data;
}

/** DELETE /api/settings/theme-config — remove only the selected scope's row. */
export async function resetThemeConfig(
  selector: ThemeConfigSelector,
): Promise<{ key: string; removed: boolean }> {
  const response = await api.delete<{ key: string; removed: boolean }>("/settings/theme-config", {
    params: themeConfigParams(selector),
  });
  return response.data;
}
