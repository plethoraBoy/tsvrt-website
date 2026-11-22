import { Body, Controller, Delete, Get, Inject, Param, Post, Put, Query } from "@nestjs/common";
import { ApiBearerAuth, ApiTags } from "@nestjs/swagger";
import { PrismaService } from "../prisma/prisma.service";
import { D, str } from "../common/money";
import { Permissions } from "../common/decorators/permissions.decorator";
import { PERMISSIONS } from "../common/permissions";
import { CurrentUser, type AuthenticatedUser } from "../common/decorators/current-user.decorator";
import { IngredientBatchesService } from "./batches.service";
import { ReorderAlertsService } from "./reorder-alerts.service";

@ApiTags("inventory")
@ApiBearerAuth()
@Controller("ingredients")
export class InventoryController {
  constructor(
    @Inject(PrismaService) private readonly prisma: PrismaService,
    @Inject(IngredientBatchesService) private readonly batches: IngredientBatchesService,
    @Inject(ReorderAlertsService) private readonly alerts: ReorderAlertsService
  ) {}

  @Get()
  @Permissions(PERMISSIONS.inventory.view)
  ingredients() {
    return this.prisma.ingredient.findMany({ include: { inventories: true }, orderBy: { name: "asc" } });
  }

  @Post()
  @Permissions(PERMISSIONS.inventory.manage)
  createIngredient(@Body() body: Record<string, unknown>) {
    return this.prisma.ingredient.create({ data: body as any });
  }

  @Put(":id")
  @Permissions(PERMISSIONS.inventory.manage)
  updateIngredient(@Param("id") id: string, @Body() body: Record<string, unknown>) {
    return this.prisma.ingredient.update({ where: { id }, data: body as any });
  }

  @Delete(":id")
  @Permissions(PERMISSIONS.inventory.manage)
  removeIngredient(@Param("id") id: string) {
    return this.prisma.ingredient.delete({ where: { id } });
  }

  @Get("inventory")
  @Permissions(PERMISSIONS.inventory.view)
  inventory(@Query("branchId") branchId?: string) {
    return this.prisma.inventory.findMany({
      where: branchId ? { branchId } : {},
      include: { ingredient: true, branch: true },
    });
  }

  @Get("reorder/alerts")
  @Permissions(PERMISSIONS.inventory.view)
  reorderAlerts(@Query("branchId") branchId?: string, @CurrentUser() user?: AuthenticatedUser) {
    return this.alerts.list(user, branchId);
  }

  @Post("inventory/adjust")
  @Permissions(PERMISSIONS.inventory.manage)
  async adjust(@Body() body: { branchId: string; ingredientId: string; quantity: string | number; type: string; reason?: string; userId?: string }) {
    const quantity = str(D(body.quantity));
    const [inventory] = await this.prisma.$transaction([
      this.prisma.inventory.upsert({
        where: { branchId_ingredientId: { branchId: body.branchId, ingredientId: body.ingredientId } },
        update: { quantity: { increment: quantity } },
        create: { branchId: body.branchId, ingredientId: body.ingredientId, quantity },
      }),
      this.prisma.stockAdjustment.create({
        data: {
          branchId: body.branchId,
          ingredientId: body.ingredientId,
          quantity,
          type: body.type,
          reason: body.reason ?? null,
          userId: body.userId ?? null,
        },
      }),
    ]);
    return inventory;
  }

  @Post("inventory/set")
  @Permissions(PERMISSIONS.inventory.manage)
  setStock(@Body() body: { branchId: string; ingredientId: string; quantity: string | number }) {
    return this.prisma.inventory.upsert({
      where: { branchId_ingredientId: { branchId: body.branchId, ingredientId: body.ingredientId } },
      update: { quantity: str(D(body.quantity)) },
      create: { branchId: body.branchId, ingredientId: body.ingredientId, quantity: str(D(body.quantity)) },
    });
  }

  @Get("suppliers")
  @Permissions(PERMISSIONS.inventory.view)
  suppliers() {
    return this.prisma.supplier.findMany();
  }

  @Post("suppliers")
  @Permissions(PERMISSIONS.inventory.manage)
  createSupplier(@Body() body: Record<string, unknown>) {
    return this.prisma.supplier.create({ data: body as any });
  }

  @Get("purchase-orders")
  @Permissions(PERMISSIONS.inventory.view)
  purchaseOrders() {
    return this.prisma.purchaseOrder.findMany({ include: { supplier: true, items: { include: { ingredient: true } } } });
  }

  @Post("purchase-orders")
  @Permissions(PERMISSIONS.inventory.manage)
  createPurchaseOrder(@Body() body: { items: Record<string, unknown>[]; [key: string]: unknown }) {
    const { items, ...rest } = body;
    return this.prisma.purchaseOrder.create({ data: { ...(rest as any), items: { create: items as any[] } } as any });
  }

  @Post("batches")
  @Permissions(PERMISSIONS.inventory.manage)
  createBatch(@Body() body: unknown) {
    return this.batches.create(body);
  }

  @Get("batches/expiring")
  @Permissions(PERMISSIONS.inventory.view)
  expiringBatches(
    @Query("branchId") branchId?: string,
    @Query("days") days?: string,
    @Query("includeExpired") includeExpired?: string
  ) {
    return this.batches.expiring({ branchId, days, includeExpired });
  }

  @Get("batches")
  @Permissions(PERMISSIONS.inventory.view)
  listBatches(
    @Query("branchId") branchId?: string,
    @Query("ingredientId") ingredientId?: string,
    @Query("includeConsumed") includeConsumed?: string
  ) {
    return this.batches.list({ branchId, ingredientId, includeConsumed });
  }

  @Get("batches/:id/usage")
  @Permissions(PERMISSIONS.inventory.view)
  batchUsageHistory(@Param("id") id: string) {
    return this.batches.usageHistory(id);
  }

  @Post("batches/:id/usage")
  @Permissions(PERMISSIONS.inventory.manage)
  recordBatchUsage(
    @Param("id") id: string,
    @Body() body: unknown,
    @CurrentUser() user?: AuthenticatedUser
  ) {
    return this.batches.recordUsage(id, body, user?.id);
  }
}
