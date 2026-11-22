import { formatCurrency, formatNumber } from "@restaurant-pos/shared";
import { describe, expect, it } from "vitest";
import { translate } from "@/lib/i18n";
import {
  offlineOperationLabel,
  syncStatusLabel,
  SYNC_STATUS_LABEL_KEYS,
} from "@/lib/offlineMessages";
import { formatMoney, formatQuantity } from "@/lib/money";

describe("offline and status labels", () => {
  it("uses shared keys for queued operation titles", () => {
    expect(offlineOperationLabel("en", "CREATE_ORDER")).toBe(translate("en", "orders.title"));
    expect(offlineOperationLabel("ta", "CREATE_ORDER")).toBe(translate("ta", "orders.title"));
    expect(offlineOperationLabel("ta", "UPDATE_TABLE")).toBe(translate("ta", "nav.tables"));
  });

  it("uses shared keys for sync statuses", () => {
    expect(SYNC_STATUS_LABEL_KEYS.FAILED).toBe("syncStatus.status.failed");
    expect(syncStatusLabel("en", "PENDING")).toBe("Pending");
    expect(syncStatusLabel("ta", "PENDING")).toBe("நிலுவையில்");
    expect(syncStatusLabel("ta", "FAILED")).toBe("தோல்வி");
  });

  it("formats money and quantities with shared locale-aware formatters", () => {
    expect(formatMoney(123450, "en")).toBe(formatCurrency(1234.5, "en"));
    expect(formatMoney(123450, "ta")).toBe(formatCurrency(1234.5, "ta"));
    expect(formatQuantity(12, "en")).toBe(formatNumber(12, "en", { maximumFractionDigits: 2 }));
    expect(formatQuantity(12, "ta")).toBe(formatNumber(12, "ta", { maximumFractionDigits: 2 }));
  });
});
