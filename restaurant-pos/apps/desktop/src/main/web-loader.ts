import { spawn, type ChildProcess } from "node:child_process";
import { resolveLocale, translate, type Locale } from "@restaurant-pos/shared";
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import type { StartupConfig } from "../shared/contract";

export interface WebAppResolution {
  url: string;
  allowedOrigins: string[];
  allowedFilePrefix?: string;
  dispose(): void;
}

export interface WebAppLoaderOptions {
  isPackaged: boolean;
  config: StartupConfig;
  resourcesPath: string;
  env: NodeJS.ProcessEnv;
  /** Live locale from the renderer, used for startup errors after a language switch. */
  locale?: () => Locale;
  /** Override for tests and diagnostics; production uses the 15s default below. */
  webStartupTimeoutMs?: number;
}

function originOf(value: string): string | undefined {
  try {
    return new URL(value).origin;
  } catch {
    return undefined;
  }
}

function isLoopback(value: string): boolean {
  try {
    const url = new URL(value);
    return ["localhost", "127.0.0.1", "::1", "[::1]"].includes(url.hostname);
  } catch {
    return false;
  }
}

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/** Standalone output is nested under the tracing root in monorepos (for example, apps/web). */
function findStandaloneServer(root: string, maxDepth = 8): string | undefined {
  if (!fs.existsSync(root)) return undefined;

  const queue: Array<{ directory: string; depth: number }> = [{ directory: root, depth: 0 }];
  while (queue.length > 0) {
    const current = queue.shift();
    if (!current) break;

    const candidate = path.join(current.directory, "server.js");
    if (fs.existsSync(candidate) && fs.statSync(candidate).isFile()) return candidate;
    if (current.depth >= maxDepth) continue;

    for (const entry of fs.readdirSync(current.directory, { withFileTypes: true })) {
      if (!entry.isDirectory() || entry.name === "node_modules" || entry.name === ".git") continue;
      queue.push({ directory: path.join(current.directory, entry.name), depth: current.depth + 1 });
    }
  }

  return undefined;
}

async function waitForHttp(url: string, timeoutMs = 15_000, locale: Locale = "en"): Promise<void> {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    try {
      const response = await fetch(url, { signal: AbortSignal.timeout(1000) });
      if (response.status < 500) return;
    } catch {
      // Server may still be starting.
    }
    await delay(250);
  }
  throw new Error(translate(locale, "desktop.web.startupTimeout", { url }));
}

/** Resolves the dev URL or a bundled Next.js standalone/static export. */
export class WebAppLoader {
  constructor(private readonly options: WebAppLoaderOptions) {}

  async resolve(): Promise<WebAppResolution> {
    const locale = resolveLocale(this.options.locale?.() ?? this.options.config.locale);
    if (this.options.config.webUrl) {
      const webUrl = this.options.config.webUrl;
      if (!isLoopback(webUrl)) throw new Error(translate(locale, "desktop.web.loopbackOnly"));
      await waitForHttp(webUrl, 10_000, locale);
      const origin = originOf(webUrl);
      return {
        url: webUrl,
        allowedOrigins: origin ? [origin] : [],
        dispose: () => undefined
      };
    }

    const webRoot = path.join(this.options.resourcesPath, "web");
    const standaloneRoot = path.join(webRoot, "standalone");
    const serverPath =
      findStandaloneServer(standaloneRoot) ??
      (fs.existsSync(path.join(webRoot, "server.js")) ? path.join(webRoot, "server.js") : undefined);

    if (serverPath) {
      const port = this.resolvePort();
      const server = this.startNextServer(serverPath, path.dirname(serverPath), port);
      const url = `http://127.0.0.1:${port}`;
      try {
        await waitForHttp(url, this.options.webStartupTimeoutMs ?? 15_000, locale);
      } catch (error) {
        // Give a freshly spawned child a moment to initialize before killing it.
        // On loaded systems the process can otherwise be terminated before it
        // has written its runtime files, which makes orphan diagnostics flaky.
        await delay(250);
        // Never leave a standalone Next.js process behind when startup fails.
        this.stopServer(server);
        throw error;
      }
      return {
        url,
        allowedOrigins: [`http://127.0.0.1:${port}`],
        dispose: () => this.stopServer(server)
      };
    }

    const indexPath = path.join(webRoot, "index.html");
    if (fs.existsSync(indexPath)) {
      const filePrefix = pathToFileURL(`${webRoot}${path.sep}`).toString();
      return {
        url: pathToFileURL(indexPath).toString(),
        allowedOrigins: [],
        allowedFilePrefix: filePrefix,
        dispose: () => undefined
      };
    }

    throw new Error(translate(locale, "desktop.web.notFound"));
  }

  private resolvePort(): number {
    const configured = Number(this.options.env.POS_DESKTOP_WEB_PORT);
    return Number.isInteger(configured) && configured >= 1024 && configured <= 65535 ? configured : 4310;
  }

  private startNextServer(serverPath: string, workingDirectory: string, port: number): ChildProcess {
    return spawn(process.execPath, [serverPath], {
      cwd: workingDirectory,
      env: {
        ...process.env,
        ELECTRON_RUN_AS_NODE: "1",
        HOSTNAME: "127.0.0.1",
        PORT: String(port),
        POS_API_BASE_URL: this.options.config.apiBaseUrl
      },
      stdio: "ignore",
      windowsHide: true
    });
  }

  private stopServer(server: ChildProcess | undefined): void {
    if (!server || server.killed || server.exitCode !== null) return;
    server.kill();
  }
}
