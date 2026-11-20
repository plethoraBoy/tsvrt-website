import type {
  CustomerDisplayInput,
  DrawerInput,
  HardwareStatusView,
  KitchenTicketInput,
  ReceiptInput,
  ScannerConfigInput,
  ScannerReportInput
} from "../shared/contract";
import type { BrowserWindowConstructor } from "../types/electron";
import { CashDrawerAdapter, CustomerDisplayAdapter } from "./peripherals";
import { PrinterManager } from "./printer";
import { HidScannerStub, KeyboardWedgeScannerAdapter } from "./scanner";
import { aggregateStatus, type HardwareOperationResult, type HardwareStatusListener } from "./types";

export interface HardwareManagerOptions {
  browserWindow: BrowserWindowConstructor;
  receiptWidth: "58mm" | "80mm";
  scanner?: ScannerConfigInput;
  drawerPulse?: (pulseMs: number) => Promise<void>;
  displayWriter?: (lines: string[]) => Promise<void>;
}

/** Single facade used by IPC. All failures are converted to structured statuses. */
export class HardwareManager {
  readonly printer: PrinterManager;
  readonly scanner: KeyboardWedgeScannerAdapter;
  private readonly hidScanner = new HidScannerStub();
  private readonly drawer: CashDrawerAdapter;
  private readonly display: CustomerDisplayAdapter;
  private listeners = new Set<HardwareStatusListener>();

  constructor(private readonly options: HardwareManagerOptions) {
    this.printer = new PrinterManager(options.browserWindow, { width: options.receiptWidth });
    this.scanner = new KeyboardWedgeScannerAdapter();
    if (options.scanner) this.scanner.configure(options.scanner);
    this.drawer = new CashDrawerAdapter(options.drawerPulse);
    this.display = new CustomerDisplayAdapter(options.displayWriter);
  }

  subscribe(listener: HardwareStatusListener): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  private emit(): HardwareStatusView {
    const status = this.getStatus();
    for (const listener of this.listeners) listener(status);
    return status;
  }

  getStatus(): HardwareStatusView {
    return aggregateStatus([
      ...this.printer.getStatus().components,
      this.scanner.status(),
      this.hidScanner.status(),
      this.drawer.status(),
      this.display.status()
    ]);
  }

  async printReceipt(input: ReceiptInput): Promise<HardwareOperationResult> {
    const result = await this.printer.printReceipt(input);
    this.emit();
    return result;
  }

  async printKitchenTicket(input: KitchenTicketInput): Promise<HardwareOperationResult> {
    const result = await this.printer.printKitchenTicket(input);
    this.emit();
    return result;
  }

  async openDrawer(input: DrawerInput): Promise<HardwareOperationResult> {
    const result = await this.drawer.open(input);
    this.emit();
    return result;
  }

  async showCustomerMessage(input: CustomerDisplayInput): Promise<HardwareOperationResult> {
    const result = await this.display.show(input);
    this.emit();
    return result;
  }

  configureScanner(input: ScannerConfigInput): HardwareStatusView {
    this.scanner.configure(input);
    return this.emit();
  }

  /** Accepts a completed wedge scan from the preload observer and returns a validated event. */
  reportScan(input: ScannerReportInput): ScannerReportInput | null {
    try {
      const config = this.scanner.getConfig();
      if (!config.enabled) return null;
      if (input.code.length < config.minLength || input.code.length > config.maxLength) return null;
      return {
        code: input.code,
        source: input.source,
        at: input.at ?? new Date().toISOString()
      };
    } catch {
      return null;
    }
  }
}
