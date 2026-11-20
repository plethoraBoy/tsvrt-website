import { BadRequestException, Inject, Injectable } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";
import { D, str } from "../common/money";
import { buildCsvWithBom, type CsvCell } from "./csv";
import { renderReportFile, type ReportFile } from "./exports";
import {
  isReportExportFormat,
  parseReportFilters,
  type ReportDefaultRange,
  type ReportFilters,
  type ReportFormat,
  type ReportQuery,
} from "./filters";
import type { DashboardReport, PagedEnvelope, SalesReport } from "./reports.types";

interface OrderWhere {
  status: { not: string };
  branchId?: string;
  items?: { some: { menuItem: { categoryId: string } } };
  createdAt?: { gte: Date; lte: Date };
}

interface InventoryWhere {
  branchId?: string;
  updatedAt?: { gte: Date; lte: Date };
  ingredient?: { recipeItems: { some: { recipe: { menuItem: { categoryId: string } } } } };
}

@Injectable()
export class ReportsService {
  constructor(@Inject(PrismaService) private readonly prisma: PrismaService) {}

  private filters(
    query: ReportQuery,
    defaultRange: ReportDefaultRange,
    defaultFormat: ReportFormat = "json"
  ): ReportFilters {
    try {
      return parseReportFilters(query, { defaultRange, defaultFormat });
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : "report.invalidQuery";
      throw new BadRequestException(message);
    }
  }

  private async exportFile(
    baseName: string,
    filters: ReportFilters,
    rows: () => Promise<CsvCell[][]>
  ): Promise<ReportFile> {
    if (!isReportExportFormat(filters.format)) throw new BadRequestException("report.invalidExportFormat");
    return renderReportFile(baseName, filters.format, await rows());
  }

  private dateWhere(filters: ReportFilters): { gte: Date; lte: Date } | undefined {
    if (!filters.from && !filters.to) return undefined;
    return {
      gte: filters.from ?? new Date(0),
      lte: filters.to ?? new Date(8640000000000000),
    };
  }

  private orderWhere(filters: ReportFilters, withDate = true): OrderWhere {
    const where: OrderWhere = { status: { not: "CANCELLED" } };
    if (filters.branchId) where.branchId = filters.branchId;
    if (filters.categoryId) where.items = { some: { menuItem: { categoryId: filters.categoryId } } };
    const date = withDate ? this.dateWhere(filters) : undefined;
    if (date) where.createdAt = date;
    return where;
  }

  private inventoryWhere(filters: ReportFilters): InventoryWhere {
    const where: InventoryWhere = {};
    if (filters.branchId) where.branchId = filters.branchId;
    const date = this.dateWhere(filters);
    if (date) where.updatedAt = date;
    if (filters.categoryId) {
      where.ingredient = {
        recipeItems: { some: { recipe: { menuItem: { categoryId: filters.categoryId } } } },
      };
    }
    return where;
  }

  private orderInclude() {
    return {
      branch: true,
      items: { include: { menuItem: { include: { category: true } } } },
    };
  }

  private itemMatchesCategory(item: { menuItem?: { categoryId?: string } | null }, categoryId?: string): boolean {
    return !categoryId || item.menuItem?.categoryId === categoryId;
  }

  async sales(query: ReportQuery): Promise<SalesReport | ReportFile> {
    const filters = this.filters(query, "last30Days");
    if (isReportExportFormat(filters.format)) return this.exportFile("sales-report", filters, () => this.salesRows(filters));
    return this.salesSummary(filters);
  }

  async salesSummary(filters: ReportFilters): Promise<SalesReport> {
    const orders = await this.prisma.order.findMany({
      where: this.orderWhere(filters),
      include: this.orderInclude(),
      orderBy: { createdAt: "asc" },
    });
    const totalSales = orders.reduce((sum, order) => sum.plus(order.total), D(0));
    const byDay: Record<string, number> = {};
    const itemMap = new Map<string, { name: string; qty: number; revenue: number }>();

    for (const order of orders) {
      const day = order.createdAt.toISOString().slice(0, 10);
      byDay[day] = (byDay[day] ?? 0) + D(order.total).toNumber();
      for (const item of order.items) {
        if (!this.itemMatchesCategory(item, filters.categoryId)) continue;
        const entry = itemMap.get(item.menuItemId) ?? {
          name: item.menuItem?.nameTa || item.menuItem?.name || item.menuItemId,
          qty: 0,
          revenue: 0,
        };
        entry.qty += item.quantity;
        entry.revenue += D(item.total).toNumber();
        itemMap.set(item.menuItemId, entry);
      }
    }

    const paymentDate = this.dateWhere(filters);
    const payments = await this.prisma.payment.findMany({
      where: {
        ...(paymentDate ? { createdAt: paymentDate } : {}),
        order: this.orderWhere(filters, false),
      },
    });
    const paymentBreakdown: Record<string, number> = {};
    for (const payment of payments) {
      paymentBreakdown[payment.method] = (paymentBreakdown[payment.method] ?? 0) + D(payment.amount).toNumber();
    }

    const count = orders.length;
    return {
      totalSales: totalSales.toNumber(),
      totalOrders: count,
      avgOrderValue: count ? totalSales.dividedBy(count).toNumber() : 0,
      byDay,
      topItems: [...itemMap.values()].sort((a, b) => b.revenue - a.revenue).slice(0, 10),
      paymentBreakdown,
    };
  }

  async salesPaged(query: ReportQuery): Promise<PagedEnvelope<unknown>> {
    const filters = this.filters(query, "last30Days");
    const where = this.orderWhere(filters);
    const skip = (filters.page - 1) * filters.pageSize;
    const [data, total] = await this.prisma.$transaction([
      this.prisma.order.findMany({
        where,
        include: { branch: true, customer: true, table: true, items: this.orderInclude().items },
        orderBy: { createdAt: "desc" },
        skip,
        take: filters.pageSize,
      }),
      this.prisma.order.count({ where }),
    ]);
    return {
      data,
      page: filters.page,
      pageSize: filters.pageSize,
      total,
      totalPages: Math.max(1, Math.ceil(total / filters.pageSize)),
    };
  }

  async salesExport(query: ReportQuery): Promise<string> {
    return this.salesCsv(this.filters(query, "last30Days"));
  }

  async salesExportFile(query: ReportQuery): Promise<ReportFile> {
    const filters = this.filters(query, "last30Days", "csv");
    return this.exportFile("sales-report", filters, () => this.salesRows(filters));
  }

  async salesCsv(filters: ReportFilters): Promise<string> {
    return buildCsvWithBom(await this.salesRows(filters));
  }

  async salesRows(filters: ReportFilters): Promise<CsvCell[][]> {
    const orders = await this.prisma.order.findMany({
      where: this.orderWhere(filters),
      include: this.orderInclude(),
      orderBy: { createdAt: "asc" },
    });
    const rows: CsvCell[][] = [
      ["Date", "Order #", "Branch", "Item", "Category", "Quantity", "Revenue"],
    ];
    for (const order of orders) {
      for (const item of order.items) {
        if (!this.itemMatchesCategory(item, filters.categoryId)) continue;
        rows.push([
          order.createdAt.toISOString(),
          order.orderNumber,
          order.branch?.name ?? "",
          item.menuItem?.nameTa || item.menuItem?.name || item.menuItemId,
          item.menuItem?.category?.name ?? "",
          item.quantity,
          str(D(item.total)),
        ]);
      }
    }
    return rows;
  }

  async dashboard(query: ReportQuery): Promise<DashboardReport> {
    const filters = this.filters(query, "today");
    const where = this.orderWhere(filters);

    const orders = await this.prisma.order.findMany({
      where,
      include: { items: { include: { menuItem: true } } },
    });
    const totalSales = orders.reduce((sum, order) => sum.plus(order.total), D(0));

    const inventoryWhere: InventoryWhere = {};
    if (filters.branchId) inventoryWhere.branchId = filters.branchId;
    if (filters.categoryId) {
      inventoryWhere.ingredient = {
        recipeItems: { some: { recipe: { menuItem: { categoryId: filters.categoryId } } } },
      };
    }
    const inventory = await this.prisma.inventory.findMany({
      where: inventoryWhere,
      include: { ingredient: true },
    });

    const bestSellerMap = new Map<string, { name: string; qty: number }>();
    for (const order of orders) {
      for (const item of order.items) {
        if (!this.itemMatchesCategory(item, filters.categoryId)) continue;
        const entry = bestSellerMap.get(item.menuItemId) ?? {
          name: item.menuItem?.nameTa || item.menuItem?.name || item.menuItemId,
          qty: 0,
        };
        entry.qty += item.quantity;
        bestSellerMap.set(item.menuItemId, entry);
      }
    }

    const recentWhere: OrderWhere = { status: { not: "CANCELLED" } };
    if (filters.branchId) recentWhere.branchId = filters.branchId;
    if (filters.categoryId) {
      recentWhere.items = { some: { menuItem: { categoryId: filters.categoryId } } };
    }

    return {
      totalSales: totalSales.toNumber(),
      totalOrders: orders.length,
      avgOrderValue: orders.length ? totalSales.dividedBy(orders.length).toNumber() : 0,
      pending: orders.filter((order) => ["PENDING", "ACCEPTED", "PREPARING"].includes(order.status)).length,
      completed: orders.filter((order) => ["COMPLETED", "READY", "SERVED"].includes(order.status)).length,
      cancelled: await this.prisma.order.count({ where: { ...where, status: "CANCELLED" } }),
      lowStock: inventory.filter((row) => D(row.quantity).lte(row.ingredient.minStock)),
      bestSellers: [...bestSellerMap.values()].sort((a, b) => b.qty - a.qty).slice(0, 5),
      recent: await this.prisma.order.findMany({
        where: recentWhere,
        orderBy: { createdAt: "desc" },
        take: 8,
        include: { items: true, customer: true, table: true },
      }),
    };
  }

  async inventoryPaged(query: ReportQuery): Promise<PagedEnvelope<unknown>> {
    const filters = this.filters(query, "none");
    const where = this.inventoryWhere(filters);
    const skip = (filters.page - 1) * filters.pageSize;
    const [data, total] = await this.prisma.$transaction([
      this.prisma.inventory.findMany({
        where,
        include: { ingredient: true, branch: true },
        orderBy: { updatedAt: "desc" },
        skip,
        take: filters.pageSize,
      }),
      this.prisma.inventory.count({ where }),
    ]);
    return {
      data,
      page: filters.page,
      pageSize: filters.pageSize,
      total,
      totalPages: Math.max(1, Math.ceil(total / filters.pageSize)),
    };
  }

  async inventory(query: ReportQuery): Promise<unknown[] | ReportFile> {
    const filters = this.filters(query, "none");
    if (isReportExportFormat(filters.format)) {
      return this.exportFile("inventory-report", filters, () => this.inventoryRows(filters));
    }
    return this.prisma.inventory.findMany({
      where: this.inventoryWhere(filters),
      include: { ingredient: true, branch: true },
    });
  }

  async inventoryExport(query: ReportQuery): Promise<string> {
    return this.inventoryCsv(this.filters(query, "none"));
  }

  async inventoryExportFile(query: ReportQuery): Promise<ReportFile> {
    const filters = this.filters(query, "none", "csv");
    return this.exportFile("inventory-report", filters, () => this.inventoryRows(filters));
  }

  async inventoryCsv(filters: ReportFilters): Promise<string> {
    return buildCsvWithBom(await this.inventoryRows(filters));
  }

  async inventoryRows(filters: ReportFilters): Promise<CsvCell[][]> {
    const rows = await this.prisma.inventory.findMany({
      where: this.inventoryWhere(filters),
      include: { ingredient: true, branch: true },
      orderBy: [{ branchId: "asc" }, { ingredientId: "asc" }],
    });
    const csvRows: CsvCell[][] = [
      ["Updated at", "Branch", "Ingredient", "Ingredient (Tamil)", "Quantity", "Unit", "Minimum stock", "Cost per unit", "Stock value"],
    ];
    for (const row of rows) {
      csvRows.push([
        row.updatedAt.toISOString(),
        row.branch?.name ?? "",
        row.ingredient.name,
        row.ingredient.nameTa ?? "",
        str(D(row.quantity)),
        row.ingredient.unit,
        str(D(row.ingredient.minStock)),
        str(D(row.ingredient.costPerUnit)),
        str(D(row.quantity).times(row.ingredient.costPerUnit)),
      ]);
    }
    return csvRows;
  }

  private staffWhere(filters: ReportFilters) {
    const date = this.dateWhere(filters);
    return {
      deletedAt: null,
      ...(filters.branchId ? { branchId: filters.branchId } : {}),
      ...(date ? { createdAt: date } : {}),
    };
  }

  async staffPaged(query: ReportQuery): Promise<PagedEnvelope<unknown>> {
    const filters = this.filters(query, "none");
    const where = this.staffWhere(filters);
    const skip = (filters.page - 1) * filters.pageSize;
    const [data, total] = await this.prisma.$transaction([
      this.prisma.user.findMany({
        where,
        include: { role: true, branch: true },
        orderBy: { name: "asc" },
        skip,
        take: filters.pageSize,
      }),
      this.prisma.user.count({ where }),
    ]);
    return {
      data,
      page: filters.page,
      pageSize: filters.pageSize,
      total,
      totalPages: Math.max(1, Math.ceil(total / filters.pageSize)),
    };
  }

  async staff(query: ReportQuery): Promise<unknown[] | ReportFile> {
    const filters = this.filters(query, "none");
    if (isReportExportFormat(filters.format)) return this.exportFile("staff-report", filters, () => this.staffRows(filters));
    return this.prisma.user.findMany({ where: this.staffWhere(filters), include: { role: true } });
  }

  async staffExport(query: ReportQuery): Promise<string> {
    return this.staffCsv(this.filters(query, "none"));
  }

  async staffExportFile(query: ReportQuery): Promise<ReportFile> {
    const filters = this.filters(query, "none", "csv");
    return this.exportFile("staff-report", filters, () => this.staffRows(filters));
  }

  async staffCsv(filters: ReportFilters): Promise<string> {
    return buildCsvWithBom(await this.staffRows(filters));
  }

  async staffRows(filters: ReportFilters): Promise<CsvCell[][]> {
    const users = await this.prisma.user.findMany({
      where: this.staffWhere(filters),
      include: { role: true, branch: true },
      orderBy: { name: "asc" },
    });
    const rows: CsvCell[][] = [["Name", "Email", "Role", "Branch", "Status", "Joined"]];
    for (const user of users) {
      rows.push([
        user.name,
        user.email,
        user.role?.name ?? "",
        user.branch?.name ?? "",
        user.active ? "Active" : "Inactive",
        user.createdAt.toISOString(),
      ]);
    }
    return rows;
  }
}
