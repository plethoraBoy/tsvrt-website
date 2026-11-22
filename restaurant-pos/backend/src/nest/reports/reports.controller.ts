import { Controller, Get, Inject, Query, Res } from "@nestjs/common";
import { ApiBearerAuth, ApiOperation, ApiTags } from "@nestjs/swagger";
import type { Response } from "express";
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

  private prepareFile(res: Response, file: ReportFile): string | Buffer {
    res.setHeader("Content-Type", file.contentType);
    res.setHeader("Content-Disposition", `attachment; filename="${file.filename}"`);
    res.setHeader("Cache-Control", "no-store");
    return file.body;
  }

  @Get("analytics")
  @ApiOperation({ summary: "Customer lifetime value, retention, reorder and wastage analytics" })
  @Permissions(PERMISSIONS.reports.view)
  analytics(@Query() query: ReportQuery) {
    return this.reports.analytics(query);
  }

  @Get("sales/paged")
  @ApiOperation({ summary: "Paginated sales records with optional filters" })
  @Permissions(PERMISSIONS.reports.view)
  salesPaged(@Query() query: ReportQuery) {
    return this.reports.salesPaged(query);
  }

  @Get("sales/export")
  @ApiOperation({ summary: "Export filtered sales as CSV, XLSX or PDF (default CSV)" })
  @Permissions(PERMISSIONS.reports.export)
  async salesExport(@Query() query: ReportQuery, @Res({ passthrough: true }) res: Response) {
    return this.prepareFile(res, await this.reports.salesExportFile(query));
  }

  @Get("sales")
  @ApiOperation({ summary: "Sales summary; pass format=csv|xlsx|pdf for a download" })
  @Permissions(PERMISSIONS.reports.view)
  async sales(@Query() query: ReportQuery, @Res({ passthrough: true }) res: Response) {
    const result: SalesReport | ReportFile = await this.reports.sales(query);
    if (isReportFile(result)) return this.prepareFile(res, result);
    return result;
  }

  @Get("inventory/paged")
  @ApiOperation({ summary: "Paginated inventory records with optional filters" })
  @Permissions(PERMISSIONS.inventory.view)
  inventoryPaged(@Query() query: ReportQuery) {
    return this.reports.inventoryPaged(query);
  }

  @Get("inventory/export")
  @ApiOperation({ summary: "Export filtered inventory as CSV, XLSX or PDF (default CSV)" })
  @Permissions(PERMISSIONS.reports.export)
  async inventoryExport(@Query() query: ReportQuery, @Res({ passthrough: true }) res: Response) {
    return this.prepareFile(res, await this.reports.inventoryExportFile(query));
  }

  @Get("inventory")
  @ApiOperation({ summary: "Inventory report; pass format=csv|xlsx|pdf for a download" })
  @Permissions(PERMISSIONS.inventory.view)
  async inventory(@Query() query: ReportQuery, @Res({ passthrough: true }) res: Response) {
    const result = await this.reports.inventory(query);
    if (isReportFile(result)) return this.prepareFile(res, result);
    return result;
  }

  @Get("staff/paged")
  @ApiOperation({ summary: "Paginated staff records with optional filters" })
  @Permissions(PERMISSIONS.staff.view)
  staffPaged(@Query() query: ReportQuery) {
    return this.reports.staffPaged(query);
  }

  @Get("staff/export")
  @ApiOperation({ summary: "Export filtered staff report as CSV, XLSX or PDF (default CSV)" })
  @Permissions(PERMISSIONS.reports.export)
  async staffExport(@Query() query: ReportQuery, @Res({ passthrough: true }) res: Response) {
    return this.prepareFile(res, await this.reports.staffExportFile(query));
  }

  @Get("staff")
  @ApiOperation({ summary: "Staff report; pass format=csv|xlsx|pdf for a download" })
  @Permissions(PERMISSIONS.staff.view)
  async staff(@Query() query: ReportQuery, @Res({ passthrough: true }) res: Response) {
    const result = await this.reports.staff(query);
    if (isReportFile(result)) return this.prepareFile(res, result);
    return result;
  }

  @Get("summary/export")
  @ApiOperation({ summary: "Export the all-in-one business summary as CSV, XLSX or PDF (default CSV)" })
  @Permissions(PERMISSIONS.reports.export)
  async summaryExport(@Query() query: ReportQuery, @Res({ passthrough: true }) res: Response) {
    return this.prepareFile(res, await this.reports.summaryExportFile(query));
  }

  @Get("summary")
  @ApiOperation({
    summary: "All-in-one business summary with sales, orders, cart, staff, procurement and prior-period comparison",
  })
  @Permissions(PERMISSIONS.reports.view)
  async summary(@Query() query: ReportQuery, @Res({ passthrough: true }) res: Response) {
    const result: BusinessSummaryReport | ReportFile = await this.reports.summary(query);
    if (isReportFile(result)) return this.prepareFile(res, result);
    return result;
  }

  @Get("dashboard")
  @ApiOperation({ summary: "Operations dashboard; accepts from, to, branchId and categoryId filters" })
  @Permissions(PERMISSIONS.dashboard.view)
  dashboard(@Query() query: ReportQuery): Promise<DashboardReport> {
    return this.reports.dashboard(query);
  }
}
