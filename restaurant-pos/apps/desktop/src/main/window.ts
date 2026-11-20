import path from "node:path";
import { en, ta } from "@restaurant-pos/shared";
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
  const messages = locale === "ta" ? ta : en;
  const window = new electron.BrowserWindow({
    width: 1280,
    height: 800,
    minWidth: 800,
    minHeight: 600,
    show: false,
    fullscreen: services.startup.fullscreen,
    backgroundColor: services.startup.theme === "dark" ? "#111827" : "#ffffff",
    title: messages.desktop.title,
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

  window.once("ready-to-show", () => {
    window.show();
    window.focus();
  });

  try {
    await window.loadURL(resolution.url);
  } catch {
    const localizedPage = writeErrorPage(
      electron.app.getPath("userData"),
      locale,
      "http://localhost:3000"
    );
    await window
      .loadFile(localizedPage)
      .catch(() => window.loadFile(errorPagePath(electron)).catch(() => undefined));
  }

  return window;
}
