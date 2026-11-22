import { Controller, Get, Inject, Query, Req, Res } from "@nestjs/common";
import { ApiBearerAuth, ApiOperation, ApiTags } from "@nestjs/swagger";
import type { Request, Response } from "express";
import { resolveRequestLocale, type LocaleRequest } from "../common/i18n";
import { Permissions } from "../common/decorators/permissions.decorator";
import { PERMISSIONS } from "../common/permissions";
import { isReportFile, type ReportFile } from "./exports";
import type { ReportQuery } from "./filters";
import { ReportsService } from "./reports.service";
import type { BusinessSummaryReport, DashboardReport, SalesReport } from "./reports.types";

@ApiTags("reports")
@ApiBearerAuth()
@Controller("reports")
export class ReportsController {
  constructor(@Inject(ReportsService) private readonly reports: ReportsService) {}

  private localizedQuery(query: ReportQuery, request?: Request): ReportQuery {
    const locale = resolveRequestLocale(request as unknown as LocaleRequest | null, query);
    return { ...query, locale };
  }

  private prepareFile(res: Response, file: ReportFile): string | Buffer {
    res.setHeader("Content-Type", file.contentType);
    res.setHeader("Content-Disposition", `attachment; filename="${file.filename}"`);
    res.setHeader("Cache-Control", "no-store");
    return file.body;
  }

  @Get("analytics")
  @ApiOperation({ summary: "Customer lifetime value, retention, reorder and wastage analytics" })
  @Permissions(PERMISSIONS.reports.view)
  analytics(@Query() query: ReportQuery, @Req() request?: Request) {
    return this.reports.analytics(this.localizedQuery(query, request));
  }

  @Get("sales/paged")
  @ApiOperation({ summary: "Paginated sales records with optional filters" })
  @Permissions(PERMISSIONS.reports.view)
  salesPaged(@Query() query: ReportQuery, @Req() request?: Request) {
    return this.reports.salesPaged(this.localizedQuery(query, request));
  }

  @Get("sales/export")
  @ApiOperation({ summary: "Export filtered sales as CSV, XLSX or PDF (default CSV)" })
  @Permissions(PERMISSIONS.reports.export)
  async salesExport(@Query() query: ReportQuery, @Res({ passthrough: true }) res: Response, @Req() request?: Request) {
    return this.prepareFile(res, await this.reports.salesExportFile(this.localizedQuery(query, request)));
  }

  @Get("sales")
  @ApiOperation({ summary: "Sales summary; pass format=csv|xlsx|pdf for a download" })
  @Permissions(PERMISSIONS.reports.view)
  async sales(@Query() query: ReportQuery, @Res({ passthrough: true }) res: Response, @Req() request?: Request) {
    const result: SalesReport | ReportFile = await this.reports.sales(this.localizedQuery(query, request));
    if (isReportFile(result)) return this.prepareFile(res, result);
    return result;
  }

  @Get("inventory/paged")
  @ApiOperation({ summary: "Paginated inventory records with optional filters" })
  @Permissions(PERMISSIONS.inventory.view)
  inventoryPaged(@Query() query: ReportQuery, @Req() request?: Request) {
    return this.reports.inventoryPaged(this.localizedQuery(query, request));
  }

  @Get("inventory/export")
  @ApiOperation({ summary: "Export filtered inventory as CSV, XLSX or PDF (default CSV)" })
  @Permissions(PERMISSIONS.reports.export)
  async inventoryExport(@Query() query: ReportQuery, @Res({ passthrough: true }) res: Response, @Req() request?: Request) {
    return this.prepareFile(res, await this.reports.inventoryExportFile(this.localizedQuery(query, request)));
  }

  @Get("inventory")
  @ApiOperation({ summary: "Inventory report; pass format=csv|xlsx|pdf for a download" })
  @Permissions(PERMISSIONS.inventory.view)
  async inventory(@Query() query: ReportQuery, @Res({ passthrough: true }) res: Response, @Req() request?: Request) {
    const result = await this.reports.inventory(this.localizedQuery(query, request));
    if (isReportFile(result)) return this.prepareFile(res, result);
    return result;
  }

  @Get("staff/paged")
  @ApiOperation({ summary: "Paginated staff records with optional filters" })
  @Permissions(PERMISSIONS.staff.view)
  staffPaged(@Query() query: ReportQuery, @Req() request?: Request) {
    return this.reports.staffPaged(this.localizedQuery(query, request));
  }

  @Get("staff/export")
  @ApiOperation({ summary: "Export filtered staff report as CSV, XLSX or PDF (default CSV)" })
  @Permissions(PERMISSIONS.reports.export)
  async staffExport(@Query() query: ReportQuery, @Res({ passthrough: true }) res: Response, @Req() request?: Request) {
    return this.prepareFile(res, await this.reports.staffExportFile(this.localizedQuery(query, request)));
  }

  @Get("staff")
  @ApiOperation({ summary: "Staff report; pass format=csv|xlsx|pdf for a download" })
  @Permissions(PERMISSIONS.staff.view)
  async staff(@Query() query: ReportQuery, @Res({ passthrough: true }) res: Response, @Req() request?: Request) {
    const result = await this.reports.staff(this.localizedQuery(query, request));
    if (isReportFile(result)) return this.prepareFile(res, result);
    return result;
  }

  @Get("summary/export")
  @ApiOperation({ summary: "Export the all-in-one business summary as CSV, XLSX or PDF (default CSV)" })
  @Permissions(PERMISSIONS.reports.export)
  async summaryExport(@Query() query: ReportQuery, @Res({ passthrough: true }) res: Response, @Req() request?: Request) {
    return this.prepareFile(res, await this.reports.summaryExportFile(this.localizedQuery(query, request)));
  }

  @Get("summary")
  @ApiOperation({
    summary: "All-in-one business summary with sales, orders, cart, staff, procurement and prior-period comparison",
  })
  @Permissions(PERMISSIONS.reports.view)
  async summary(@Query() query: ReportQuery, @Res({ passthrough: true }) res: Response, @Req() request?: Request) {
    const result: BusinessSummaryReport | ReportFile = await this.reports.summary(this.localizedQuery(query, request));
    if (isReportFile(result)) return this.prepareFile(res, result);
    return result;
  }

  @Get("dashboard")
  @ApiOperation({ summary: "Operations dashboard; accepts from, to, branchId and categoryId filters" })
  @Permissions(PERMISSIONS.dashboard.view)
  dashboard(@Query() query: ReportQuery, @Req() request?: Request): Promise<DashboardReport> {
    return this.reports.dashboard(this.localizedQuery(query, request));
  }
}
