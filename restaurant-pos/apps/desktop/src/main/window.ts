import path from "node:path";
import { APP_NAME, BRAND_COLORS, windowIconPath } from "./brand";
import { resolveErrorPageLocale, writeErrorPage } from "./error-page";
import { attachNavigationPolicy } from "./navigation";
import type { DesktopServices } from "./services";
import type { WebAppResolution } from "./web-loader";
import type { BrowserWindowLike, ElectronApi } from "../types/electron";

function errorPagePath(electron: ElectronApi): string {
  const processResources = (process as NodeJS.Process & { resourcesPath?: string }).resourcesPath;
  return electron.app.isPackaged && processResources
    ? path.join(processResources, "error.html")
    : path.join(__dirname, "..", "..", "resources", "error.html");
}

export async function createMainWindow(
  electron: ElectronApi,
  services: DesktopServices,
  resolution: WebAppResolution
): Promise<BrowserWindowLike> {
  const locale = resolveErrorPageLocale(services.preferences.get().locale);
  const window = new electron.BrowserWindow({
    width: 1280,
    height: 800,
    minWidth: 800,
    minHeight: 600,
    show: false,
    backgroundColor:
      services.startup.theme === "dark" ? BRAND_COLORS.windowBackgroundDark : BRAND_COLORS.windowBackgroundLight,
    title: APP_NAME,
    icon: windowIconPath(electron),
    webPreferences: {
      preload: path.join(__dirname, "..", "preload", "index.js"),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      webSecurity: true,
      allowRunningInsecureContent: false,
      experimentalFeatures: false,
      spellcheck: false,
      partition: "persist:restaurant-pos"
    }
  });

  attachNavigationPolicy(window.webContents, electron.shell, {
    allowedOrigins: resolution.allowedOrigins,
    ...(resolution.allowedFilePrefix ? { allowedFilePrefix: resolution.allowedFilePrefix } : {})
  });

  // Apply fullscreen after the window is ready: setting it at construction can
  // race the native window on some platforms, and a destroyed window must not
  // be shown from this lifecycle callback.
  window.once("ready-to-show", () => {
    if (window.isDestroyed()) return;
    try {
      window.setFullScreen?.(services.startup.fullscreen);
    } catch {
      // The window is still usable in windowed mode if fullscreen is rejected.
    }
    window.show();
    window.focus();
  });

  try {
    await window.loadURL(resolution.url);
  } catch {
    if (window.isDestroyed()) return window;
    const localizedPage = writeErrorPage(
      electron.app.getPath("userData"),
      locale,
      "http://localhost:3000"
    );
    await window.loadFile(localizedPage).catch(() => {
      if (window.isDestroyed()) return undefined;
      return window.loadFile(errorPagePath(electron)).catch(() => undefined);
    });
  }

  return window;
}
