import { BadRequestException } from "@nestjs/common";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { ReceiptLabels } from "./receipt-export.types";

const LABEL_KEYS: readonly (keyof ReceiptLabels)[] = [
  "title",
  "invoiceNumber",
  "issuedAt",
  "seller",
  "buyer",
  "gstin",
  "placeOfSupply",
  "hsnSac",
  "item",
  "quantity",
  "rate",
  "amount",
  "subtotal",
  "taxableValue",
  "discount",
  "cgst",
  "sgst",
  "igst",
  "taxTotal",
  "serviceCharge",
  "deliveryCharge",
  "grandTotal",
  "paid",
  "balance",
  "paymentMethod",
  "table",
  "cashier",
  "customer",
  "thankYou",
  "currencySymbol",
  "tamilScriptLabel",
  "tamilUnicodeNote",
  "pdfTamilFallbackNote",
  "whatsappMessage",
];

/** Fallback only: localized labels come from the workspace locale files/query overrides. */
const DEFAULT_LABELS: ReceiptLabels = {
  title: "TAX INVOICE",
  invoiceNumber: "Invoice",
  issuedAt: "Date",
  seller: "Seller",
  buyer: "Buyer",
  gstin: "GSTIN",
  placeOfSupply: "Place of supply",
  hsnSac: "HSN/SAC",
  item: "Item",
  quantity: "Qty",
  rate: "Rate",
  amount: "Amount",
  subtotal: "Subtotal",
  taxableValue: "Taxable value",
  discount: "Discount",
  cgst: "CGST",
  sgst: "SGST",
  igst: "IGST",
  taxTotal: "Tax",
  serviceCharge: "Service charge",
  deliveryCharge: "Delivery charge",
  grandTotal: "Grand total",
  paid: "Paid",
  balance: "Balance",
  paymentMethod: "Payment",
  table: "Table",
  cashier: "Cashier",
  customer: "Customer",
  thankYou: "Thank you",
  currencySymbol: "INR ",
  tamilScriptLabel: "தமிழ்",
  tamilUnicodeNote:
    "Tamil (தமிழ்) is Unicode; use a Unicode-capable thermal printer or the embedded-font PDF receipt.",
  pdfTamilFallbackNote: "Tamil text is not embedded in this PDF; use the Unicode receipt.",
  whatsappMessage: "Invoice {invoiceNumber} from {sellerName} for {total} on {issuedAt}",
};

function compact(partial: Partial<ReceiptLabels>): Partial<ReceiptLabels> {
  const result: Partial<ReceiptLabels> = {};
  for (const key of LABEL_KEYS) {
    const value = partial[key];
    if (typeof value === "string") result[key] = value;
  }
  return result;
}

function textAt(value: unknown, path: readonly string[]): string | undefined {
  let current: unknown = value;
  for (const segment of path) {
    if (!current || typeof current !== "object") return undefined;
    current = (current as Record<string, unknown>)[segment];
  }
  return typeof current === "string" ? current : undefined;
}

function labelsFromLocale(locale: unknown): Partial<ReceiptLabels> {
  const legacy = compact({
    title: textAt(locale, ["billing", "receipt", "title"]),
    invoiceNumber: textAt(locale, ["receipt", "invoice"]),
    gstin: textAt(locale, ["receipt", "gstin"]),
    subtotal: textAt(locale, ["pos", "cart", "subtotal"]),
    discount: textAt(locale, ["pos", "cart", "discount"]),
    cgst: textAt(locale, ["billing", "tax", "cgst"]),
    sgst: textAt(locale, ["billing", "tax", "sgst"]),
    igst: textAt(locale, ["billing", "tax", "igst"]),
    taxTotal: textAt(locale, ["pos", "cart", "tax"]),
    serviceCharge: textAt(locale, ["pos", "cart", "serviceCharge"]),
    deliveryCharge: textAt(locale, ["pos", "cart", "deliveryCharge"]),
    grandTotal: textAt(locale, ["pos", "cart", "grandTotal"]),
    table: textAt(locale, ["receipt", "table"]),
    cashier: textAt(locale, ["receipt", "cashier"]),
    thankYou: textAt(locale, ["receipt", "thankYou"]),
  });

  const structured: Partial<ReceiptLabels> = {};
  for (const key of LABEL_KEYS) {
    const value = textAt(locale, ["receipt", "labels", key]);
    if (value !== undefined) structured[key] = value;
  }
  return { ...legacy, ...structured };
}

function readLocale(acceptLanguage: string | undefined): unknown {
  const language = acceptLanguage?.toLowerCase().startsWith("ta") ? "ta" : "en";
  const path = join(__dirname, "..", "..", "..", "..", "packages", "shared", "src", "locales", `${language}.json`);
  try {
    return JSON.parse(readFileSync(path, "utf8")) as unknown;
  } catch {
    return undefined;
  }
}

function parseOverrides(raw: string | undefined): Partial<ReceiptLabels> {
  if (!raw) return {};
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw) as unknown;
  } catch {
    throw new BadRequestException("labels must be a JSON object");
  }
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    throw new BadRequestException("labels must be a JSON object");
  }

  const source = parsed as Record<string, unknown>;
  const result: Partial<ReceiptLabels> = {};
  for (const key of LABEL_KEYS) {
    const value = source[key];
    if (typeof value === "string") result[key] = value;
  }
  return result;
}

/** Resolves locale-derived labels with explicit per-request overrides. */
export function resolveReceiptLabels(raw: string | undefined, acceptLanguage: string | undefined): ReceiptLabels {
  return { ...DEFAULT_LABELS, ...labelsFromLocale(readLocale(acceptLanguage)), ...parseOverrides(raw) };
}
