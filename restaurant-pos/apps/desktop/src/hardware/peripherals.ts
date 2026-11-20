import type { CustomerDisplayInput, DrawerInput } from "../shared/contract";
import { makeStatus, type HardwareOperationResult } from "./types";
import { aggregateStatus } from "./types";

/** Cash drawer adapter. A pulse writer can be injected for real hardware. */
export class CashDrawerAdapter {
  constructor(private readonly pulse?: (pulseMs: number) => Promise<void>) {}

  status() {
    return makeStatus(
      "cash-drawer",
      "cash-drawer",
      this.pulse ? "ready" : "simulated",
      this.pulse ? undefined : "Cash drawer adapter is a deterministic stub"
    );
  }

  async open(input: DrawerInput): Promise<HardwareOperationResult> {
    try {
      if (this.pulse) await this.pulse(input.pulseMs);
      return {
        ok: true,
        status: aggregateStatus([this.status()]),
        detail: this.pulse ? `Drawer pulse ${input.pulseMs}ms` : `Simulated drawer pulse ${input.pulseMs}ms`
      };
    } catch (error) {
      return {
        ok: false,
        status: aggregateStatus([makeStatus("cash-drawer", "cash-drawer", "error", "Cash drawer failed")]),
        detail: error instanceof Error ? error.message : "Cash drawer failed"
      };
    }
  }
}

/** Customer-facing display adapter with a deterministic in-memory fallback. */
export class CustomerDisplayAdapter {
  private lastMessage: string[] = [];

  constructor(private readonly writer?: (lines: string[]) => Promise<void>) {}

  status() {
    return makeStatus(
      "customer-display",
      "customer-display",
      this.writer ? "ready" : "simulated",
      this.writer ? undefined : "Customer display adapter is a deterministic stub"
    );
  }

  async show(input: CustomerDisplayInput): Promise<HardwareOperationResult> {
    try {
      const lines = input.lines.map((line) => line.slice(0, 80));
      if (this.writer) await this.writer(lines);
      else this.lastMessage = lines;
      return {
        ok: true,
        status: aggregateStatus([this.status()]),
        detail: this.writer ? undefined : `Displayed: ${this.lastMessage.join(" | ")}`
      };
    } catch (error) {
      return {
        ok: false,
        status: aggregateStatus([makeStatus("customer-display", "customer-display", "error", "Customer display failed")]),
        detail: error instanceof Error ? error.message : "Customer display failed"
      };
    }
  }
}
