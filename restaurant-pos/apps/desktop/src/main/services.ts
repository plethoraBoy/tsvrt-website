import path from "node:path";
import { resolveStartupConfig, sanitizeStartupConfig } from "../config/startup";
import { HardwareManager } from "../hardware/manager";
import { OfflineQueue } from "../offline/queue";
import { SyncService } from "../offline/sync";
import { EVENTS } from "../shared/channels";
import type { StartupConfig } from "../shared/contract";
import { LocalStore } from "../storage/local-store";
import { PreferencesStore } from "../storage/preferences-store";
import { SecureStore } from "../storage/secure-store";
import type { ElectronApi } from "../types/electron";
import { AppUpdater } from "./updater";
import { WebAppLoader } from "./web-loader";

export interface DesktopServices {
  startup: StartupConfig;
  store: LocalStore;
  secureStore: SecureStore;
  preferences: PreferencesStore;
  queue: OfflineQueue;
  sync: SyncService;
  hardware: HardwareManager;
  updater: AppUpdater;
  webLoader: WebAppLoader;
  broadcast(channel: string, payload: unknown): void;
  dispose(): void;
}

export interface ServiceOptions {
  electron: ElectronApi;
  env: NodeJS.ProcessEnv;
  userDataPath: string;
  resourcesPath: string;
}

export function createServices(options: ServiceOptions): DesktopServices {
  const { electron } = options;
  const startup = resolveStartupConfig({
    isPackaged: electron.app.isPackaged,
    env: options.env,
    userDataPath: options.userDataPath
  });

  const broadcast = (channel: string, payload: unknown): void => {
    for (const window of electron.BrowserWindow.getAllWindows()) {
      if (!window.isDestroyed()) window.webContents.send(channel, payload);
    }
  };

  const store = new LocalStore(path.join(options.userDataPath, "pos-desktop.json"));
  const secureStore = new SecureStore(path.join(options.userDataPath, "pos-secrets.bin"), electron.safeStorage);
  const preferences = new PreferencesStore(store);
  const queue = new OfflineQueue(store);

  const hardware = new HardwareManager({
    browserWindow: electron.BrowserWindow,
    receiptWidth: startup.hardware.receiptWidth,
    scanner: {
      enabled: startup.hardware.scannerEnabled,
      minLength: startup.hardware.scannerMinLength,
      maxLength: startup.hardware.scannerMaxLength,
      interKeyDelayMs: startup.hardware.interKeyDelayMs
    }
  });

  let sync: SyncService;
  sync = new SyncService({
    queue,
    apiBaseUrl: startup.apiBaseUrl,
    isOnline: () => electron.net.isOnline(),
    tokenProvider: () => secureStore.getTokens(),
    setTokens: (tokens) => {
      secureStore.setTokens(tokens);
    },
    clearTokens: () => secureStore.clear(),
    onStatus: (status) => broadcast(EVENTS.syncStatus, status)
  });

  const updater = new AppUpdater({
    enabled: startup.autoUpdate,
    isPackaged: electron.app.isPackaged,
    ...(startup.updateFeedUrl ? { feedUrl: startup.updateFeedUrl } : {}),
    onStatus: (status) => broadcast(EVENTS.updateStatus, status)
  });

  const webLoader = new WebAppLoader({
    isPackaged: electron.app.isPackaged,
    config: startup,
    resourcesPath: options.resourcesPath,
    env: options.env
  });

  preferences.subscribe((value) => broadcast(EVENTS.preferencesChanged, value));
  queue.subscribe(() => {
    broadcast(EVENTS.queueChanged, undefined);
    broadcast(EVENTS.syncStatus, sync.status());
  });
  hardware.subscribe((status) => broadcast(EVENTS.hardwareStatus, status));

  if (startup.offlineEnabled) sync.start();

  // Touch the sanitizer here so accidental secret additions are caught during startup.
  sanitizeStartupConfig(startup);

  return {
    startup,
    store,
    secureStore,
    preferences,
    queue,
    sync,
    hardware,
    updater,
    webLoader,
    broadcast,
    dispose() {
      sync.stop();
    }
  };
}
