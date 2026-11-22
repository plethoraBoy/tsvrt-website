import Constants from "expo-constants";
import * as Network from "expo-network";
import * as SecureStore from "expo-secure-store";

const BACKEND_URL_KEY = "skyview_pos_backend_url";
const NETWORK_PREFIX_KEY = "skyview_pos_network_prefix";
const BACKEND_PORT = 4000;
const PROBE_TIMEOUT_MS = 900;
const PROBE_BATCH_SIZE = 24;

/** Fallback only; the app discovers the current backend on the active network. */
export const DEFAULT_LOCAL_BACKEND = "http://192.168.0.108:4000/api";

function trim(url: string): string {
  return url.trim().replace(/\/+$/, "");
}

/** Build-time override, when one is explicitly configured. */
export function configuredBackendUrl(): string | null {
  const value =
    process.env.EXPO_PUBLIC_API_BASE_URL ??
    (Constants.expoConfig?.extra?.apiBaseUrl as string | undefined);
  return value ? trim(value) : null;
}

async function readStored(key: string): Promise<string | null> {
  try {
    const value = await SecureStore.getItemAsync(key);
    return value ? trim(value) : null;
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

export function saveBackendUrl(url: string): Promise<void> {
  return writeStored(BACKEND_URL_KEY, url);
}

function subnetPrefix(ip: string): string | null {
  const parts = ip.split(".");
  if (parts.length !== 4 || parts.some((part) => !/^\d{1,3}$/.test(part))) return null;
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
  const match = /^(https?):\/\/([^/:]+)(?::\d+)?/.exec(url);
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
    const payload = (await response.json()) as { status?: string };
    return payload?.status === "ok";
  } catch {
    return false;
  } finally {
    clearTimeout(timeout);
  }
}

async function probeBackendUrl(url: string): Promise<string | null> {
  try {
    const match = /^(https?):\/\/([^/:]+)(?::(\d+))?/.exec(trim(url));
    if (!match) return null;
    const protocol = match[1];
    const host = match[2];
    const port = match[3] ? Number(match[3]) : protocol === "https" ? 443 : BACKEND_PORT;
    return (await probeEndpoint(protocol, host, port)) ? trim(url) : null;
  } catch {
    return null;
  }
}

async function probeSubnet(prefix: string | null): Promise<string | null> {
  if (!prefix) return null;
  let ownHost = -1;
  try {
    const parts = (await Network.getIpAddressAsync()).split(".");
    if (subnetPrefix(parts.join(".")) === prefix) ownHost = Number(parts[3]);
  } catch {
    // Still scan the known prefix without excluding our own address.
  }

  // Try the router and common low host numbers first; the PC is often there.
  const ordered = [
    1,
    2,
    ...Array.from({ length: 254 }, (_, index) => index + 1).filter(
      (host) => host !== 1 && host !== 2 && host !== ownHost,
    ),
  ];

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

/**
 * Find a reachable backend on the current network. A previously discovered URL
 * on this subnet is checked first, then the build-time override, then the whole
 * local subnet is scanned when the PC's IP has changed.
 */
export async function discoverBackendUrl(): Promise<string> {
  const currentPrefix = await currentSubnetPrefix();
  const saved = await getSavedBackendUrl();
  const savedPrefix = await readStored(NETWORK_PREFIX_KEY);
  const configured = configuredBackendUrl();
  const sameNetworkSaved = Boolean(
    saved && (!savedPrefix || !currentPrefix || savedPrefix === currentPrefix),
  );

  const preferred = [
    sameNetworkSaved ? saved : null,
    configured,
    DEFAULT_LOCAL_BACKEND,
    saved,
  ].filter((value): value is string => Boolean(value));

  for (const url of new Set(preferred)) {
    const reachable = await probeBackendUrl(url);
    if (reachable) {
      await saveBackendUrl(reachable);
      await writeStored(NETWORK_PREFIX_KEY, currentPrefix ?? subnetPrefix(hostFromBackendUrl(url) ?? "") ?? "");
      return reachable;
    }
  }

  const discovered = await probeSubnet(currentPrefix);
  if (discovered) {
    await saveBackendUrl(discovered);
    await writeStored(NETWORK_PREFIX_KEY, currentPrefix ?? "");
    return discovered;
  }

  return configured ?? saved ?? DEFAULT_LOCAL_BACKEND;
}
