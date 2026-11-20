import { describe, expect, it } from "vitest";
import { registerIpcHandlers } from "../src/main/ipc";
import type { DesktopServices } from "../src/main/services";
import { CHANNELS, EVENTS } from "../src/shared/channels";
import type { ElectronApi } from "../src/types/electron";

interface Broadcast {
  channel: string;
  payload: unknown;
}

function createHarness() {
  const listeners = new Map<string, (...args: unknown[]) => void>();
  const broadcasts: Broadcast[] = [];

  const ipcMain = {
    handle: () => undefined,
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
    hardware: {
      reportScan: (report: unknown) => report
    },
    broadcast: (channel: string, payload: unknown) => {
      broadcasts.push({ channel, payload });
    }
  } as unknown as DesktopServices;

  registerIpcHandlers(electron, services);
  return { listeners, broadcasts };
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
});
