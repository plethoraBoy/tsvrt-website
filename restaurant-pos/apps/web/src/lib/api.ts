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
