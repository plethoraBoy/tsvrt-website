import path from "node:path";
import { pathToFileURL } from "node:url";
import { registerIpcHandlers } from "./ipc";
import { createServices, type DesktopServices } from "./services";
import { createMainWindow } from "./window";
import { WebAppLoader, type WebAppResolution } from "./web-loader";
import { loadElectron, type BrowserWindowLike } from "../types/electron";

const electron = loadElectron();
let services: DesktopServices | null = null;
let resolution: WebAppResolution | null = null;
let mainWindow: BrowserWindowLike | null = null;

function resourcesPath(): string {
  const processResources = (process as NodeJS.Process & { resourcesPath?: string }).resourcesPath;
  return electron.app.isPackaged && processResources
    ? processResources
    : path.join(__dirname, "..", "..", "resources");
}

function errorResolution(): WebAppResolution {
  const root = resourcesPath();
  return {
    url: pathToFileURL(path.join(root, "error.html")).toString(),
    allowedOrigins: [],
    allowedFilePrefix: pathToFileURL(`${root}${path.sep}`).toString(),
    dispose: () => undefined
  };
}

async function openWindow(): Promise<void> {
  if (!services || mainWindow && !mainWindow.isDestroyed()) {
    mainWindow?.focus();
    return;
  }
  const activeResolution = resolution ?? errorResolution();
  mainWindow = await createMainWindow(electron, services as DesktopServices, activeResolution);
  mainWindow.on("closed", () => {
    mainWindow = null;
  });
}

electron.app.on("second-instance", () => {
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.show();
    mainWindow.focus();
  }
});

const hasLock = electron.app.requestSingleInstanceLock();

if (!hasLock) {
  electron.app.quit();
} else {
  electron.app.commandLine.appendSwitch("disable-features", "CalculateNativeWinOcclusion");

  void electron.app.whenReady().then(async () => {
    try {
      services = createServices({
        electron,
        env: process.env,
        userDataPath: electron.app.getPath("userData"),
        resourcesPath: resourcesPath()
      });

      electron.nativeTheme.themeSource = services.startup.theme;
      registerIpcHandlers(electron, services);

      const loader = services.webLoader ?? new WebAppLoader({
        isPackaged: electron.app.isPackaged,
        config: services.startup,
        resourcesPath: resourcesPath(),
        env: process.env
      });
      try {
        resolution = await loader.resolve();
      } catch (error) {
        console.error("[desktop] web application resolution failed:", error);
        resolution = errorResolution();
      }

      await openWindow();
      services.updater.initialize();
    } catch (error) {
      console.error("[desktop] startup failed:", error);
    }
  });

  electron.app.on("activate", () => {
    void openWindow();
  });

  electron.app.on("window-all-closed", () => {
    if (process.platform !== "darwin") electron.app.quit();
  });

  electron.app.on("before-quit", () => {
    services?.dispose();
    resolution?.dispose();
  });
}
