import { createApiClient } from "@restaurant-pos/api-client";
import { Platform } from "react-native";
import { configuredBackendUrl, DEFAULT_LOCAL_BACKEND } from "./backendDiscovery";
import { secureTokenStorage } from "./secureTokenStorage";

const fallbackBaseUrl =
  Platform.OS === "ios" ? "http://localhost:4000/api" : DEFAULT_LOCAL_BACKEND;

const configuredBaseUrl = configuredBackendUrl() ?? fallbackBaseUrl;

let unauthorizedHandler: (() => void) | null = null;

export const api = createApiClient({
  baseUrl: configuredBaseUrl,
  storage: secureTokenStorage,
  onUnauthorized: () => unauthorizedHandler?.(),
});

/** Current backend URL; discovery updates the shared client at runtime. */
export function getApiBaseUrl(): string {
  return api.getBaseUrl();
}

export function setUnauthorizedHandler(handler: () => void): void {
  unauthorizedHandler = handler;
}

export { ApiError } from "@restaurant-pos/api-client";
export type { ApiErrorCode } from "@restaurant-pos/api-client";
