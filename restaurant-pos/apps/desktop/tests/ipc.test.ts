import { describe, expect, it } from "vitest";
import { registerIpcHandlers } from "../src/main/ipc";
import type { DesktopServices } from "../src/main/services";
import { CHANNELS, EVENTS } from "../src/shared/channels";
import type { ElectronApi } from "../src/types/electron";

interface Broadcast {
  channel: string;
  payload: unknown;
}

function createHarness(serviceOverrides: Partial<DesktopServices> = {}) {
  const listeners = new Map<string, (...args: unknown[]) => void>();
  const handlers = new Map<string, (event: unknown, raw: unknown) => Promise<unknown>>();
  const broadcasts: Broadcast[] = [];

  const ipcMain = {
    handle: (channel: string, listener: (event: unknown, raw: unknown) => Promise<unknown>) => {
      handlers.set(channel, listener);
    },
    removeHandler: () => undefined,
    on: (channel: string, listener: (...args: unknown[]) => void) => {
      listeners.set(channel, listener);
    },
    removeListener: (channel: string, listener: (...args: unknown[]) => void) => {
      if (listeners.get(channel) === listener) listeners.delete(channel);
    }
  };

  const electron = { ipcMain } as unknown as ElectronApi;
  const services = {
    getLocale: () => "en",
    setLocale: (locale: "en" | "ta") => locale,
    hardware: {
      reportScan: (report: unknown) => report
    },
    broadcast: (channel: string, payload: unknown) => {
      broadcasts.push({ channel, payload });
    },
    ...serviceOverrides
  } as unknown as DesktopServices;

  registerIpcHandlers(electron, services);
  return { listeners, broadcasts, handlers };
}

describe("main IPC", () => {
  it("broadcasts validated keyboard-wedge scanner events sent from preload", () => {
    const { listeners, broadcasts } = createHarness();
    const listener = listeners.get(CHANNELS.scannerReport);
    expect(listener).toBeTruthy();

    listener?.(
      {},
      { code: "987", source: "keyboard-wedge", at: "2026-01-01T00:00:00.000Z" }
    );
    expect(broadcasts).toHaveLength(1);
    expect(broadcasts[0]?.channel).toBe(EVENTS.scannerScan);

    listener?.({}, { code: "" });
    expect(broadcasts).toHaveLength(1);
  });

  it("applies renderer locale changes through the allowlisted IPC channel", async () => {
    const applied: string[] = [];
    const { handlers } = createHarness({
      setLocale: ((locale: "en" | "ta") => {
        applied.push(locale);
        return locale;
      }) as DesktopServices["setLocale"]
    });
    const handler = handlers.get(CHANNELS.localeSet);
    expect(handler).toBeTruthy();

    const result = (await handler?.({}, { locale: "ta" })) as {
      ok: boolean;
      data?: { locale: string };
    };
    expect(result.ok).toBe(true);
    expect(result.data?.locale).toBe("ta");
    expect(applied).toEqual(["ta"]);
  });
});
