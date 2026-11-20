import { buildCsvWithBom, type CsvCell } from "./csv";
import type { ReportExportFormat } from "./filters";
import { buildReportPdf } from "./pdf";
import { buildXlsx } from "./xlsx";

export const REPORT_EXPORT_CONTENT_TYPES: Record<ReportExportFormat, string> = {
  csv: "text/csv; charset=utf-8",
  xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  pdf: "application/pdf",
};

export interface ReportFile {
  filename: string;
  contentType: string;
  body: string | Buffer;
}

export function isReportFile(value: unknown): value is ReportFile {
  if (typeof value !== "object" || value === null) return false;
  const candidate = value as Partial<ReportFile>;
  return (
    typeof candidate.filename === "string" &&
    typeof candidate.contentType === "string" &&
    (typeof candidate.body === "string" || Buffer.isBuffer(candidate.body))
  );
}

export async function renderReportFile(
  baseName: string,
  format: ReportExportFormat,
  rows: readonly (readonly CsvCell[])[]
): Promise<ReportFile> {
  const filename = `${baseName}.${format}`;
  if (format === "xlsx") {
    return { filename, contentType: REPORT_EXPORT_CONTENT_TYPES.xlsx, body: buildXlsx(rows) };
  }
  if (format === "pdf") {
    const body = await buildReportPdf(baseName.replace(/-/gu, " "), rows, `${baseName}.csv`);
    return { filename, contentType: REPORT_EXPORT_CONTENT_TYPES.pdf, body: Buffer.from(body) };
  }
  return { filename, contentType: REPORT_EXPORT_CONTENT_TYPES.csv, body: buildCsvWithBom(rows) };
}
