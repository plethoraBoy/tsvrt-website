import { Injectable } from "@nestjs/common";
import { PDFDocument, StandardFonts, rgb, type PDFFont, type PDFPage } from "pdf-lib";
import { readReceiptFont, registerReceiptFontkit } from "./receipt-font";
import type { InvoiceFormat, ReceiptLabels, ReceiptSource } from "./receipt-export.types";

const MM_TO_PT = 72 / 25.4;

interface PageConfig {
  width: number;
  height: number;
  margin: number;
  fontSize: number;
  lineHeight: number;
}

const PAGE_CONFIG: Record<InvoiceFormat, PageConfig> = {
  a4: { width: 210 * MM_TO_PT, height: 297 * MM_TO_PT, margin: 36, fontSize: 10, lineHeight: 14 },
  "58mm": { width: 58 * MM_TO_PT, height: 720, margin: 10, fontSize: 8, lineHeight: 11 },
  "80mm": { width: 80 * MM_TO_PT, height: 800, margin: 14, fontSize: 8, lineHeight: 11 },
};

interface TextStyle {
  bold?: boolean;
  size?: number;
  align?: "left" | "center" | "right";
}

function sanitizeText(value: string, unicode: boolean): string {
  return Array.from(value)
    .map((character) => {
      const codePoint = character.codePointAt(0) ?? 0;
      if (unicode) return codePoint >= 32 && codePoint !== 127 ? character : " ";
      return codePoint >= 32 && codePoint <= 126 ? character : "?";
    })
    .join("");
}

function wrapForWidth(text: string, font: PDFFont, size: number, maxWidth: number): string[] {
  if (maxWidth <= 0) return [""];
  const output: string[] = [];

  for (const paragraph of text.split(/\r?\n/u)) {
    const words = paragraph.split(/\s+/u).filter((word) => word.length > 0);
    if (words.length === 0) {
      output.push("");
      continue;
    }

    let current = "";
    for (const word of words) {
      const candidate = current.length === 0 ? word : `${current} ${word}`;
      if (font.widthOfTextAtSize(candidate, size) <= maxWidth) {
        current = candidate;
        continue;
      }
      if (current.length > 0) {
        output.push(current);
        current = "";
      }
      if (font.widthOfTextAtSize(word, size) <= maxWidth) {
        current = word;
        continue;
      }

      let chunk = "";
      for (const character of Array.from(word)) {
        const next = `${chunk}${character}`;
        if (chunk.length > 0 && font.widthOfTextAtSize(next, size) > maxWidth) {
          output.push(chunk);
          chunk = character;
        } else {
          chunk = next;
        }
      }
      if (chunk.length > 0) current = chunk;
    }
    if (current.length > 0) output.push(current);
  }
  return output;
}

class PdfLayout {
  private page: PDFPage;
  private y: number;

  constructor(
    private readonly document: PDFDocument,
    private readonly font: PDFFont,
    private readonly boldFont: PDFFont,
    private readonly config: PageConfig,
    private readonly unicode: boolean
  ) {
    this.page = this.newPage();
    this.y = this.config.height - this.config.margin;
  }

  private newPage(): PDFPage {
    const page = this.document.addPage([this.config.width, this.config.height]);
    this.y = this.config.height - this.config.margin;
    return page;
  }

  private ensureSpace(height: number): void {
    if (this.y - height < this.config.margin) this.page = this.newPage();
  }

  private activeFont(style: TextStyle): PDFFont {
    return style.bold ? this.boldFont : this.font;
  }

  text(value: string, style: TextStyle = {}): void {
    const size = style.size ?? this.config.fontSize;
    const font = this.activeFont(style);
    const maxWidth = this.config.width - this.config.margin * 2;
    const lines = wrapForWidth(sanitizeText(value, this.unicode), font, size, maxWidth);

    for (const line of lines) {
      this.ensureSpace(this.config.lineHeight);
      if (line.length > 0) this.drawLine(line, style, size, font);
      this.y -= this.config.lineHeight;
    }
  }

  row(left: string, right: string, bold = false): void {
    const style: TextStyle = { bold };
    const size = this.config.fontSize;
    const font = this.activeFont(style);
    const safeRight = sanitizeText(right, this.unicode);
    const rightWidth = font.widthOfTextAtSize(safeRight, size);
    const leftWidth = Math.max(20, this.config.width - this.config.margin * 2 - rightWidth - 8);
    const leftLines = wrapForWidth(sanitizeText(left, this.unicode), font, size, leftWidth);

    leftLines.forEach((line, index) => {
      if (index > 0) {
        this.text(line, style);
        return;
      }
      this.ensureSpace(this.config.lineHeight);
      if (line.length > 0) {
        this.page.drawText(line, {
          x: this.config.margin,
          y: this.y - size,
          size,
          font,
          color: rgb(0, 0, 0),
        });
      }
      if (safeRight.length > 0) {
        this.page.drawText(safeRight, {
          x: this.config.width - this.config.margin - rightWidth,
          y: this.y - size,
          size,
          font,
          color: rgb(0, 0, 0),
        });
      }
      this.y -= this.config.lineHeight;
    });
  }

  divider(): void {
    const characterWidth = this.font.widthOfTextAtSize("-", this.config.fontSize);
    const count = Math.max(1, Math.floor((this.config.width - this.config.margin * 2) / characterWidth));
    this.text("-".repeat(count));
  }

  private drawLine(line: string, style: TextStyle, size: number, font: PDFFont): void {
    const width = font.widthOfTextAtSize(line, size);
    const x =
      style.align === "center"
        ? (this.config.width - width) / 2
        : style.align === "right"
          ? this.config.width - this.config.margin - width
          : this.config.margin;
    this.page.drawText(line, { x, y: this.y - size, size, font, color: rgb(0, 0, 0) });
  }
}

function money(value: string, labels: ReceiptLabels): string {
  return `${labels.currencySymbol}${value}`;
}

const NON_DOCUMENT_LABELS: ReadonlySet<keyof ReceiptLabels> = new Set([
  "tamilScriptLabel",
  "tamilUnicodeNote",
  "pdfTamilFallbackNote",
  "whatsappMessage",
]);

function containsTamilSourceText(source: ReceiptSource): boolean {
  const documentLabels = (Object.entries(source.labels) as Array<[keyof ReceiptLabels, string]>)
    .filter(([key]) => !NON_DOCUMENT_LABELS.has(key))
    .map(([, value]) => value);
  const values: Array<string | undefined> = [
    source.lines.map((line) => line.name).join(" "),
    source.seller.name,
    source.buyer?.name,
    ...(source.seller.addressLines ?? []),
    ...(source.buyer?.addressLines ?? []),
    ...(source.meta?.notes ?? []),
    ...documentLabels,
  ];
  return values.some((value) => typeof value === "string" && /\p{Script=Tamil}/u.test(value));
}

@Injectable()
export class ReceiptPdfService {
  async render(source: ReceiptSource, format: InvoiceFormat): Promise<Buffer> {
    const config = PAGE_CONFIG[format];
    const unicode = containsTamilSourceText(source);
    const regularFontBytes = unicode ? readReceiptFont("regular") : undefined;
    const boldFontBytes = unicode ? readReceiptFont("bold") : undefined;
    const document = await PDFDocument.create();

    if (unicode && regularFontBytes) registerReceiptFontkit(document);

    const font = regularFontBytes
      ? await document.embedFont(regularFontBytes)
      : await document.embedFont(StandardFonts.Helvetica);
    const boldFont = boldFontBytes
      ? await document.embedFont(boldFontBytes)
      : regularFontBytes
        ? font
        : await document.embedFont(StandardFonts.HelveticaBold);
    const writer = new PdfLayout(document, font, boldFont, config, unicode);
    const { labels, totals, meta, payment } = source;

    writer.text(labels.title, { bold: true, size: config.fontSize + 4, align: "center" });
    writer.row(labels.invoiceNumber, source.invoiceNumber);
    writer.row(labels.issuedAt, source.issuedAt);
    writer.divider();

    writer.text(labels.seller, { bold: true });
    writer.text(source.seller.name);
    for (const line of source.seller.addressLines ?? []) writer.text(line);
    if (source.seller.phone) writer.text(source.seller.phone);
    if (source.seller.gstin) writer.row(labels.gstin, source.seller.gstin);
    if (meta?.placeOfSupply) writer.row(labels.placeOfSupply, meta.placeOfSupply);

    if (source.buyer) {
      writer.divider();
      writer.text(labels.buyer, { bold: true });
      writer.text(source.buyer.name);
      for (const line of source.buyer.addressLines ?? []) writer.text(line);
      if (source.buyer.gstin) writer.row(labels.gstin, source.buyer.gstin);
    }

    writer.divider();
    writer.row(`${labels.item} / ${labels.quantity}`, labels.amount, true);
    writer.divider();
    for (const line of source.lines) {
      writer.row(`${line.name} x${line.quantity}`, money(line.total, labels));
      if (line.taxRate) writer.row(labels.rate, line.taxRate);
      if (line.hsnSac) writer.row(labels.hsnSac, line.hsnSac);
      if (line.taxTotal) writer.row(labels.taxTotal, money(line.taxTotal, labels));
    }

    writer.divider();
    writer.row(labels.subtotal, money(totals.subtotal, labels));
    writer.row(labels.discount, money(totals.discount, labels));
    writer.row(labels.taxableValue, money(totals.taxableValue, labels));
    writer.row(labels.cgst, money(totals.gst.cgst, labels));
    writer.row(labels.sgst, money(totals.gst.sgst, labels));
    writer.row(labels.igst, money(totals.gst.igst, labels));
    writer.row(labels.taxTotal, money(totals.taxTotal, labels));
    if (totals.serviceCharge !== undefined) writer.row(labels.serviceCharge, money(totals.serviceCharge, labels));
    if (totals.deliveryCharge !== undefined) writer.row(labels.deliveryCharge, money(totals.deliveryCharge, labels));
    writer.row(labels.grandTotal, money(totals.grandTotal, labels), true);
    if (totals.paid !== undefined) writer.row(labels.paid, money(totals.paid, labels));
    if (totals.balance !== undefined) writer.row(labels.balance, money(totals.balance, labels));

    if (payment) {
      writer.divider();
      writer.row(labels.paymentMethod, payment.method);
      if (payment.reference) writer.text(payment.reference);
    }
    for (const note of meta?.notes ?? []) writer.text(note);
    if (unicode && !regularFontBytes) writer.text(labels.pdfTamilFallbackNote);
    writer.divider();
    writer.text(labels.thankYou, { align: "center" });

    return Buffer.from(await document.save());
  }
}
