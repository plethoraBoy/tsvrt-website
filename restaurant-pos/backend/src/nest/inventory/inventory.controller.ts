import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  ForbiddenException,
  Get,
  Inject,
  NotFoundException,
  Param,
  Post,
  Put,
  Query,
} from "@nestjs/common";
import type { Prisma } from "@prisma/client";
import { ApiBearerAuth, ApiTags } from "@nestjs/swagger";
import { PrismaService } from "../prisma/prisma.service";
import { D, str } from "../common/money";
import { assertBranchAccess, scopedBranchId } from "../common/branch-scope";
import { CurrentUser, type AuthenticatedUser } from "../common/decorators/current-user.decorator";
import { Permissions } from "../common/decorators/permissions.decorator";
import { PERMISSIONS } from "../common/permissions";
import { parseBody } from "../common/input-validation";
import {
  ingredientCreateSchema,
  ingredientUpdateSchema,
  inventoryAdjustSchema,
  inventorySetSchema,
  purchaseOrderCreateSchema,
  supplierCreateSchema,
} from "../common/write-schemas";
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

  private requireBranch(user: AuthenticatedUser | undefined, requested?: string): string {
    const branchId = scopedBranchId(user, requested);
    if (!branchId) throw new BadRequestException("A branchId is required");
    return branchId;
  }

  /** Batch IDs are branch-scoped even though the batch table has no user-facing id route. */
  private async assertBatchAccess(id: string, user: AuthenticatedUser | undefined): Promise<void> {
    const batch = await this.prisma.ingredientBatch.findUnique({
      where: { id },
      select: { branchId: true },
    });
    if (!batch) throw new NotFoundException("Ingredient batch not found");
    try {
      assertBranchAccess(user, batch.branchId);
    } catch (error) {
      if (error instanceof ForbiddenException) throw new NotFoundException("Ingredient batch not found");
      throw error;
    }
  }

  @Get()
  @Permissions(PERMISSIONS.inventory.view)
  ingredients() {
    return this.prisma.ingredient.findMany({ include: { inventories: true }, orderBy: { name: "asc" } });
  }

  @Post()
  @Permissions(PERMISSIONS.inventory.manage)
  createIngredient(@Body() body: unknown) {
    const input = parseBody(ingredientCreateSchema, body);
    const data: Prisma.IngredientUncheckedCreateInput = {
      name: input.name,
      nameTa: input.nameTa ?? null,
      unit: input.unit,
      minStock: input.minStock ?? 0,
      costPerUnit: input.costPerUnit ?? 0,
      reorderPoint: input.reorderPoint ?? 0,
      leadTimeDays: input.leadTimeDays ?? 0,
    };
    return this.prisma.ingredient.create({ data });
  }

  @Put(":id")
  @Permissions(PERMISSIONS.inventory.manage)
  updateIngredient(@Param("id") id: string, @Body() body: unknown) {
    const input = parseBody(ingredientUpdateSchema, body);
    return this.prisma.ingredient.update({ where: { id }, data: input as Prisma.IngredientUncheckedUpdateInput });
  }

  @Delete(":id")
  @Permissions(PERMISSIONS.inventory.manage)
  removeIngredient(@Param("id") id: string) {
    return this.prisma.ingredient.delete({ where: { id } });
  }

  @Get("inventory")
  @Permissions(PERMISSIONS.inventory.view)
  inventory(@Query("branchId") branchId: string | undefined, @CurrentUser() user?: AuthenticatedUser) {
    const scoped = scopedBranchId(user, branchId);
    return this.prisma.inventory.findMany({
      where: scoped ? { branchId: scoped } : {},
      include: { ingredient: true, branch: true },
    });
  }

  @Get("reorder/alerts")
  @Permissions(PERMISSIONS.inventory.view)
  reorderAlerts(@Query("branchId") branchId: string | undefined, @CurrentUser() user?: AuthenticatedUser) {
    return this.alerts.list(user, branchId);
  }

  @Post("inventory/adjust")
  @Permissions(PERMISSIONS.inventory.manage)
  async adjust(@Body() body: unknown, @CurrentUser() user?: AuthenticatedUser) {
    const input = parseBody(inventoryAdjustSchema, body);
    const branchId = this.requireBranch(user, input.branchId);
    const quantity = str(D(input.quantity));
    const [inventory] = await this.prisma.$transaction([
      this.prisma.inventory.upsert({
        where: { branchId_ingredientId: { branchId, ingredientId: input.ingredientId } },
        update: { quantity: { increment: quantity } },
        create: { branchId, ingredientId: input.ingredientId, quantity },
      }),
      this.prisma.stockAdjustment.create({
        data: {
          branchId,
          ingredientId: input.ingredientId,
          quantity,
          type: input.type,
          reason: input.reason ?? null,
          // Never trust a caller-supplied userId: the audit actor is the JWT subject.
          userId: user?.id ?? null,
        },
      }),
    ]);
    return inventory;
  }

  @Post("inventory/set")
  @Permissions(PERMISSIONS.inventory.manage)
  setStock(@Body() body: unknown, @CurrentUser() user?: AuthenticatedUser) {
    const input = parseBody(inventorySetSchema, body);
    const branchId = this.requireBranch(user, input.branchId);
    const quantity = str(D(input.quantity));
    return this.prisma.inventory.upsert({
      where: { branchId_ingredientId: { branchId, ingredientId: input.ingredientId } },
      update: { quantity },
      create: { branchId, ingredientId: input.ingredientId, quantity },
    });
  }

  @Get("suppliers")
  @Permissions(PERMISSIONS.inventory.view)
  suppliers() {
    return this.prisma.supplier.findMany();
  }

  @Post("suppliers")
  @Permissions(PERMISSIONS.inventory.manage)
  createSupplier(@Body() body: unknown) {
    const input = parseBody(supplierCreateSchema, body);
    const data: Prisma.SupplierUncheckedCreateInput = {
      name: input.name,
      contact: input.contact ?? null,
      email: input.email ?? null,
      phone: input.phone ?? null,
      address: input.address ?? null,
      leadTimeDays: input.leadTimeDays ?? 0,
    };
    return this.prisma.supplier.create({ data });
  }

  @Get("purchase-orders")
  @Permissions(PERMISSIONS.inventory.view)
  purchaseOrders() {
    return this.prisma.purchaseOrder.findMany({ include: { supplier: true, items: { include: { ingredient: true } } } });
  }

  @Post("purchase-orders")
  @Permissions(PERMISSIONS.inventory.manage)
  createPurchaseOrder(@Body() body: unknown, @CurrentUser() user?: AuthenticatedUser) {
    const input = parseBody(purchaseOrderCreateSchema, body);
    const branchId = this.requireBranch(user, input.branchId);
    const data: Prisma.PurchaseOrderUncheckedCreateInput = {
      supplierId: input.supplierId,
      branchId,
      status: input.status ?? "DRAFT",
      total: input.total ?? 0,
      items: {
        create: input.items.map((item) => ({
          ingredientId: item.ingredientId,
          quantity: item.quantity,
          unitCost: item.unitCost,
          receivedQty: item.receivedQty ?? 0,
        })),
      },
    };
    return this.prisma.purchaseOrder.create({ data });
  }

  @Post("batches")
  @Permissions(PERMISSIONS.inventory.manage)
  createBatch(@Body() body: unknown, @CurrentUser() user?: AuthenticatedUser) {
    const bodyRecord = body && typeof body === "object" && !Array.isArray(body) ? (body as Record<string, unknown>) : null;
    const requested = typeof bodyRecord?.branchId === "string" ? bodyRecord.branchId : undefined;
    const branchId = scopedBranchId(user, requested);
    const prepared = branchId && bodyRecord ? { ...bodyRecord, branchId } : body;
    return this.batches.create(prepared);
  }

  @Get("batches/expiring")
  @Permissions(PERMISSIONS.inventory.view)
  expiringBatches(
    @Query("branchId") branchId: string | undefined,
    @Query("days") days: string | undefined,
    @Query("includeExpired") includeExpired: string | undefined,
    @CurrentUser() user?: AuthenticatedUser
  ) {
    return this.batches.expiring({ branchId: scopedBranchId(user, branchId), days, includeExpired });
  }

  @Get("batches")
  @Permissions(PERMISSIONS.inventory.view)
  listBatches(
    @Query("branchId") branchId: string | undefined,
    @Query("ingredientId") ingredientId: string | undefined,
    @Query("includeConsumed") includeConsumed: string | undefined,
    @CurrentUser() user?: AuthenticatedUser
  ) {
    return this.batches.list({ branchId: scopedBranchId(user, branchId), ingredientId, includeConsumed });
  }

  @Get("batches/:id/usage")
  @Permissions(PERMISSIONS.inventory.view)
  async batchUsageHistory(@Param("id") id: string, @CurrentUser() user?: AuthenticatedUser) {
    await this.assertBatchAccess(id, user);
    return this.batches.usageHistory(id);
  }

  @Post("batches/:id/usage")
  @Permissions(PERMISSIONS.inventory.manage)
  async recordBatchUsage(
    @Param("id") id: string,
    @Body() body: unknown,
    @CurrentUser() user?: AuthenticatedUser
  ) {
    await this.assertBatchAccess(id, user);
    return this.batches.recordUsage(id, body, user?.id);
  }
}
