import { createApiClient } from "@restaurant-pos/api-client";
import Constants from "expo-constants";
import { Platform } from "react-native";
import { secureTokenStorage } from "./secureTokenStorage";

const fallbackBaseUrl =
  Platform.OS === "ios" ? "http://localhost:4000/api" : "http://10.0.2.2:4000/api";

const configuredBaseUrl =
  process.env.EXPO_PUBLIC_API_BASE_URL ??
  (Constants.expoConfig?.extra?.apiBaseUrl as string | undefined) ??
  fallbackBaseUrl;

let unauthorizedHandler: (() => void) | null = null;

export const api = createApiClient({
  baseUrl: configuredBaseUrl,
  storage: secureTokenStorage,
  onUnauthorized: () => unauthorizedHandler?.(),
});

export const apiBaseUrl = configuredBaseUrl;

export function setUnauthorizedHandler(handler: () => void): void {
  unauthorizedHandler = handler;
}

export type { ApiError } from "@restaurant-pos/api-client";
