import { formatMoneyMinor } from "@restaurant-pos/business-logic";
import { RECEIPT_WIDTHS } from "@restaurant-pos/shared";
import type { KitchenTicketInput, ReceiptInput } from "../shared/contract";
import type { BrowserWindowConstructor } from "../types/electron";
import { aggregateStatus, makeStatus, type HardwareOperationResult } from "./types";

type Connection = ReceiptInput["connection"];

export interface PrintJob {
  text: string;
  html: string;
  deviceName?: string;
}

export interface PrinterTransport {
  readonly kind: Connection;
  print(job: PrintJob): Promise<{ ok: boolean; message?: string }>;
  componentState(): "ready" | "simulated" | "unavailable";
}

export class ReceiptFormatter {
  private readonly width: number;

  constructor(width: "58mm" | "80mm") {
    this.width = width === "58mm" ? RECEIPT_WIDTHS.mm58 : RECEIPT_WIDTHS.mm80;
  }

  center(value: string): string {
    const text = value.slice(0, this.width);
    const padding = Math.max(0, Math.floor((this.width - text.length) / 2));
    return `${" ".repeat(padding)}${text}`;
  }

  line(label: string, amount?: string): string {
    if (!amount) return label.slice(0, this.width);
    const amountText = amount.slice(0, Math.max(1, this.width - 2));
    const labelText = label.slice(0, Math.max(1, this.width - amountText.length - 1));
    return `${labelText.padEnd(this.width - amountText.length, " ")}${amountText.padStart(amountText.length, " ")}`;
  }

  divider(): string {
    return "-".repeat(this.width);
  }

  money(minor: number, locale: ReceiptInput["locale"]): string {
    return formatMoneyMinor(minor, { locale: locale === "ta" ? "ta-IN" : "en-IN", currency: "INR" });
  }

  formatReceipt(input: ReceiptInput): string {
    const rows: string[] = [
      this.center("RESTAURANT POS"),
      this.divider(),
      this.line(`Order #${input.orderNumber}`),
      this.divider()
    ];
    for (const line of input.lines) {
      const label = line.quantity ? `${line.quantity}x ${line.label}` : line.label;
      rows.push(this.line(label, line.amountMinor === undefined ? undefined : this.money(line.amountMinor, input.locale)));
    }
    rows.push(this.divider());
    rows.push(this.line("Subtotal", this.money(input.subtotalMinor, input.locale)));
    rows.push(this.line("Tax", this.money(input.taxMinor, input.locale)));
    rows.push(this.line("Total", this.money(input.totalMinor, input.locale)));
    if (input.footer) rows.push(this.center(input.footer));
    rows.push("");
    return rows.join("\n");
  }

  formatKitchenTicket(input: KitchenTicketInput): string {
    const rows: string[] = [
      this.center("KITCHEN TICKET"),
      this.line(`Order #${input.orderNumber}`),
      this.line(`Station: ${input.station}`),
      this.divider()
    ];
    for (const item of input.items) {
      rows.push(this.line(item.quantity ? `${item.quantity}x ${item.label}` : item.label));
    }
    if (input.notes) rows.push(this.divider(), this.line(input.notes));
    rows.push("");
    return rows.join("\n");
  }
}

function escapeHtml(value: string): string {
  const entities: Record<string, string> = {
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  };
  return value.replace(/[&<>"']/g, (character) => entities[character] ?? character);
}

function printDocument(text: string, width: "58mm" | "80mm"): string {
  const millimetres = width === "58mm" ? 58 : 80;
  return `<!doctype html><html><head><meta charset="utf-8" /><style>@page{size:${millimetres}mm auto;margin:3mm}body{font-family:monospace;font-size:11px;margin:0;white-space:pre-wrap}pre{margin:0}</style></head><body><pre>${escapeHtml(text)}</pre></body></html>`;
}

class NativeElectronTransport implements PrinterTransport {
  readonly kind: Connection = "native";

  constructor(private readonly browserWindow: BrowserWindowConstructor) {}

  componentState(): "ready" | "simulated" | "unavailable" {
    return "ready";
  }

  async print(job: PrintJob): Promise<{ ok: boolean; message?: string }> {
    return await new Promise((resolve) => {
      let settled = false;
      const window = new this.browserWindow({
        show: false,
        width: 420,
        height: 640,
        webPreferences: {
          offscreen: true,
          nodeIntegration: false,
          contextIsolation: true,
          sandbox: true,
          webSecurity: true
        }
      });

      const finish = (ok: boolean, message?: string): void => {
        if (settled) return;
        settled = true;
        if (!window.isDestroyed()) window.destroy();
        resolve({ ok, ...(message ? { message } : {}) });
      };

      const timeout = setTimeout(() => finish(false, "Native print timed out"), 15_000);
      const clear = (): void => clearTimeout(timeout);

      window.once("did-finish-load", () => {
        try {
          window.webContents.print(
            {
              silent: true,
              printBackground: false,
              ...(job.deviceName ? { deviceName: job.deviceName } : {})
            },
            (success) => {
              clear();
              finish(success, success ? undefined : "Native print dialog reported failure");
            }
          );
        } catch (error) {
          clear();
          finish(false, error instanceof Error ? error.message : "Native print failed");
        }
      });

      void window.loadURL(`data:text/html;charset=utf-8,${encodeURIComponent(job.html)}`).catch((error: unknown) => {
        clear();
        finish(false, error instanceof Error ? error.message : "Could not render print document");
      });
    });
  }
}

class StubPrinterTransport implements PrinterTransport {
  constructor(
    readonly kind: Connection,
    private readonly writer?: (job: PrintJob) => Promise<void>
  ) {}

  componentState(): "ready" | "simulated" | "unavailable" {
    return this.writer ? "ready" : "simulated";
  }

  async print(job: PrintJob): Promise<{ ok: boolean; message?: string }> {
    if (!this.writer) return { ok: true, message: `${this.kind} printer simulated` };
    try {
      await this.writer(job);
      return { ok: true };
    } catch (error) {
      return { ok: false, message: error instanceof Error ? error.message : `${this.kind} print failed` };
    }
  }
}

/** Printer facade: native Electron printing plus deterministic USB/Bluetooth/network stubs. */
export class PrinterManager {
  private readonly formatter: ReceiptFormatter;

  constructor(
    private readonly browserWindow: BrowserWindowConstructor,
    private readonly options: { width: "58mm" | "80mm" }
  ) {
    this.formatter = new ReceiptFormatter(options.width);
  }

  private transport(kind: Connection): PrinterTransport {
    if (kind === "native") return new NativeElectronTransport(this.browserWindow);
    return new StubPrinterTransport(kind);
  }

  private statusFor(kind: Connection, id: string, component: "receipt-printer" | "kitchen-printer") {
    return makeStatus(
      id,
      component,
      this.transport(kind).componentState(),
      kind === "native" ? undefined : `${kind} adapter is a deterministic stub`,
      { width: this.options.width, connection: kind }
    );
  }

  getStatus() {
    const connections: Connection[] = ["native", "usb", "bluetooth", "network"];
    return aggregateStatus(
      connections.flatMap((connection) => [
        this.statusFor(connection, `receipt-printer-${connection}`, "receipt-printer"),
        this.statusFor(connection, `kitchen-printer-${connection}`, "kitchen-printer")
      ])
    );
  }

  async printReceipt(input: ReceiptInput): Promise<HardwareOperationResult> {
    try {
      const text = this.formatter.formatReceipt(input);
      const result = await this.transport(input.connection).print({
        text,
        html: printDocument(text, input.width),
        ...(input.address ? { deviceName: input.address } : {})
      });
      return {
        ok: result.ok,
        status: aggregateStatus([this.statusFor(input.connection, "receipt-printer", "receipt-printer")]),
        ...(result.message ? { detail: result.message } : { detail: text })
      };
    } catch (error) {
      return {
        ok: false,
        status: aggregateStatus([makeStatus("receipt-printer", "receipt-printer", "error", "Receipt print failed")]),
        detail: error instanceof Error ? error.message : "Receipt print failed"
      };
    }
  }

  async printKitchenTicket(input: KitchenTicketInput): Promise<HardwareOperationResult> {
    try {
      const text = this.formatter.formatKitchenTicket(input);
      const result = await this.transport(input.connection).print({
        text,
        html: printDocument(text, input.width),
        ...(input.address ? { deviceName: input.address } : {})
      });
      return {
        ok: result.ok,
        status: aggregateStatus([this.statusFor(input.connection, "kitchen-printer", "kitchen-printer")]),
        ...(result.message ? { detail: result.message } : { detail: text })
      };
    } catch (error) {
      return {
        ok: false,
        status: aggregateStatus([makeStatus("kitchen-printer", "kitchen-printer", "error", "Kitchen print failed")]),
        detail: error instanceof Error ? error.message : "Kitchen print failed"
      };
    }
  }
}
