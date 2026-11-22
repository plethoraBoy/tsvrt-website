import Constants from "expo-constants";
import * as Network from "expo-network";
import * as SecureStore from "expo-secure-store";
import { Platform } from "react-native";

const BACKEND_URL_KEY = "skyview_pos_backend_url";
const NETWORK_PREFIX_KEY = "skyview_pos_network_prefix";
const BACKEND_PORT = 4000;
const PROBE_TIMEOUT_MS = 450;
const PROBE_BATCH_SIZE = 32;
const MAX_SCAN_HOSTS = 120;
/** Background discovery is time-boxed so it can never hold the splash screen. */
const DISCOVERY_TIMEOUT_MS = 5000;

/** Last-resort fallback only; a previously saved or discovered URL wins. */
export const DEFAULT_LOCAL_BACKEND = "http://192.168.0.108:4000/api";
const ANDROID_EMULATOR_BACKEND = "http://10.0.2.2:4000/api";
const IOS_SIMULATOR_BACKEND = "http://localhost:4000/api";

/** Emulator hosts reach the development machine through a special alias. */
function platformBackendCandidates(): string[] {
  if (Platform.OS === "android") return [ANDROID_EMULATOR_BACKEND];
  if (Platform.OS === "ios") return [IOS_SIMULATOR_BACKEND];
  return [];
}

function defaultBackendUrl(): string {
  return Platform.OS === "ios" ? IOS_SIMULATOR_BACKEND : DEFAULT_LOCAL_BACKEND;
}

function trim(url: string): string {
  return url.trim().replace(/\/+$/, "");
}

/** Accept a bare host:port and make sure API clients call the versioned route. */
export function normalizeBackendUrl(url: string): string {
  let value = trim(url);
  if (!/^https?:\/\//i.test(value)) value = `http://${value}`;
  const path = value.replace(/^https?:\/\/[^/]+/i, "") || "/";
  if (path === "/" || !path.endsWith("/api")) {
    const origin = value.slice(0, value.length - path.length);
    return `${origin}${path === "/" ? "" : path}/api`;
  }
  return value;
}

/** Build-time override, when one is explicitly configured. */
export function configuredBackendUrl(): string | null {
  const value =
    process.env.EXPO_PUBLIC_API_BASE_URL ??
    (Constants.expoConfig?.extra?.apiBaseUrl as string | undefined);
  return value?.trim() ? normalizeBackendUrl(value) : null;
}

async function readStored(key: string): Promise<string | null> {
  try {
    const value = await SecureStore.getItemAsync(key);
    return value?.trim() ? trim(value) : null;
  } catch {
    return null;
  }
}

async function writeStored(key: string, value: string): Promise<void> {
  try {
    await SecureStore.setItemAsync(key, trim(value));
  } catch {
    // SecureStore may be unavailable; discovery still works for this session.
  }
}

export function getSavedBackendUrl(): Promise<string | null> {
  return readStored(BACKEND_URL_KEY);
}

export async function saveBackendUrl(url: string): Promise<void> {
  await writeStored(BACKEND_URL_KEY, normalizeBackendUrl(url));
}

function subnetPrefix(ip: string): string | null {
  const parts = ip.split(".");
  if (parts.length !== 4 || parts.some((part) => !/^\d{1,3}$/.test(part))) return null;
  if (parts[0] === "0" || parts[0] === "127" || parts[0] === "169") return null;
  return parts.slice(0, 3).join(".");
}

async function currentSubnetPrefix(): Promise<string | null> {
  try {
    return subnetPrefix(await Network.getIpAddressAsync());
  } catch {
    return null;
  }
}

function hostFromBackendUrl(url: string): string | null {
  const match = /^(https?):\/\/([^/:]+)(?::\d+)?/i.exec(url);
  return match?.[2] ?? null;
}

async function probeEndpoint(protocol: string, host: string, port: number): Promise<boolean> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), PROBE_TIMEOUT_MS);
  try {
    const response = await fetch(`${protocol}://${host}:${port}/health`, {
      signal: controller.signal,
      cache: "no-store",
    });
    if (!response.ok) return false;
    const payload = (await response.json()) as { status?: string; service?: string };
    return payload?.status === "ok";
  } catch {
    return false;
  } finally {
    clearTimeout(timeout);
  }
}

async function probeBackendUrl(url: string): Promise<string | null> {
  try {
    const match = /^(https?):\/\/([^/:]+)(?::(\d+))?/i.exec(trim(url));
    if (!match) return null;
    const protocol = match[1];
    const host = match[2];
    const port = match[3] ? Number(match[3]) : protocol === "https" ? 443 : BACKEND_PORT;
    return (await probeEndpoint(protocol, host, port)) ? normalizeBackendUrl(url) : null;
  } catch {
    return null;
  }
}

function orderedHosts(ownHost: number): number[] {
  // Router/AP first, then the common static-DHPC range where the POS PC lives,
  // then the rest of the subnet. This keeps discovery fast on restaurant LANs.
  const common = [1, 2, ...Array.from({ length: 21 }, (_, index) => 100 + index)];
  const rest = Array.from({ length: 254 }, (_, index) => index + 1).filter(
    (host) => !common.includes(host) && host !== ownHost,
  );
  return [...new Set([...common.filter((host) => host !== ownHost), ...rest])].slice(
    0,
    MAX_SCAN_HOSTS,
  );
}

async function probeSubnet(prefix: string): Promise<string | null> {
  let ownHost = -1;
  try {
    const ip = await Network.getIpAddressAsync();
    if (subnetPrefix(ip) === prefix) ownHost = Number(ip.split(".")[3]);
  } catch {
    // Still scan the known prefix without excluding our own address.
  }

  const ordered = orderedHosts(ownHost);
  for (let index = 0; index < ordered.length; index += PROBE_BATCH_SIZE) {
    const batch = ordered.slice(index, index + PROBE_BATCH_SIZE);
    const results = await Promise.all(
      batch.map(async (host) => {
        const candidateHost = `${prefix}.${host}`;
        return (await probeEndpoint("http", candidateHost, BACKEND_PORT))
          ? `http://${candidateHost}:${BACKEND_PORT}/api`
          : null;
      }),
    );
    const found = results.find((value): value is string => Boolean(value));
    if (found) return found;
  }
  return null;
}

function withTimeout<T>(work: Promise<T>, fallback: T, timeoutMs: number): Promise<T> {
  let timer: ReturnType<typeof setTimeout>;
  return Promise.race([
    work,
    new Promise<T>((resolve) => {
      timer = setTimeout(() => resolve(fallback), timeoutMs);
    }),
  ]).finally(() => clearTimeout(timer));
}

/**
 * Synchronous-enough startup URL. This never touches the network, so the sign-in
 * screen can mount immediately on first launch.
 */
export async function resolveInitialBackendUrl(): Promise<string> {
  const saved = await getSavedBackendUrl();
  return normalizeBackendUrl(saved ?? configuredBackendUrl() ?? defaultBackendUrl());
}

/**
 * Find a reachable backend on the active network. A saved URL for this subnet is
 * checked first, then the build override, then the local subnet is scanned.
 * The whole operation is time-boxed and is safe to run off the boot path.
 */
export async function discoverBackendUrl(): Promise<string> {
  const work = (async () => {
    const currentPrefix = await currentSubnetPrefix();
    const saved = await getSavedBackendUrl();
    const savedPrefix = await readStored(NETWORK_PREFIX_KEY);
    const savedHostPrefix = subnetPrefix(hostFromBackendUrl(saved ?? "") ?? "");
    const configured = configuredBackendUrl();
    const sameNetworkSaved = Boolean(
      saved && (!savedPrefix || !currentPrefix || savedPrefix === currentPrefix),
    );

    const preferred = [
      sameNetworkSaved ? saved : null,
      configured,
      ...platformBackendCandidates(),
      DEFAULT_LOCAL_BACKEND,
      saved,
    ].filter((value): value is string => Boolean(value));

    for (const url of new Set(preferred.map(normalizeBackendUrl))) {
      const reachable = await probeBackendUrl(url);
      if (reachable) {
        await saveBackendUrl(reachable);
        await writeStored(
          NETWORK_PREFIX_KEY,
          currentPrefix ?? savedPrefix ?? savedHostPrefix ?? "",
        );
        return reachable;
      }
    }

    for (const prefix of new Set([currentPrefix, savedPrefix, savedHostPrefix].filter(Boolean))) {
      const discovered = await probeSubnet(prefix as string);
      if (discovered) {
        await saveBackendUrl(discovered);
        await writeStored(NETWORK_PREFIX_KEY, prefix as string);
        return discovered;
      }
    }

    return normalizeBackendUrl(
      configured ?? saved ?? (currentPrefix ? `http://${currentPrefix}.1:4000/api` : defaultBackendUrl()),
    );
  })();

  return withTimeout(work, normalizeBackendUrl(configuredBackendUrl() ?? defaultBackendUrl()), DISCOVERY_TIMEOUT_MS);
}
