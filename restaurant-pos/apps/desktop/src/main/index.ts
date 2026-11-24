import path from "node:path";
import { pathToFileURL } from "node:url";
import { APP_NAME } from "./brand";
import { registerIpcHandlers } from "./ipc";
import { createServices, type DesktopServices } from "./services";
import { createMainWindow } from "./window";
import { createWindowController } from "./window-controller";
import { WebAppLoader, type WebAppResolution } from "./web-loader";
import { loadElectron } from "../types/electron";

const electron = loadElectron();
// Keep the native app identity (title bar, taskbar grouping, About info) on brand.
electron.app.name = APP_NAME;
let services: DesktopServices | null = null;
let resolution: WebAppResolution | null = null;

const windowController = createWindowController({
  isReady: () => Boolean(services),
  create: () => createMainWindow(electron, services as DesktopServices, resolution ?? errorResolution()),
  onError: (error) => console.error("[desktop] window creation failed:", error)
});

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
  await windowController.open();
}

electron.app.on("second-instance", () => {
  const window = windowController.current();
  if (window && !window.isDestroyed()) {
    window.show();
    window.focus();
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
