import { Body, Controller, Get, Headers, Inject, Param, Patch, Post, Query, Req } from "@nestjs/common";
import { ApiBearerAuth, ApiOperation, ApiTags } from "@nestjs/swagger";
import type { Request } from "express";
import { OrdersService, type CreateOrderInput } from "./orders.service";
import { CurrentUser, type AuthenticatedUser } from "../common/decorators/current-user.decorator";
import { Permissions } from "../common/decorators/permissions.decorator";
import { PERMISSIONS } from "../common/permissions";
import { scopedBranchId } from "../common/branch-scope";
import { parseInput } from "../floors/floors.validation";
import {
  createSplitsSchema,
  linkTableSchema,
  settleSplitSchema,
  tableIdsQuerySchema,
} from "./orders.schemas";

@ApiTags("orders")
@ApiBearerAuth()
@Controller("orders")
export class OrdersController {
  constructor(@Inject(OrdersService) private readonly orders: OrdersService) {}

  @Get()
  @ApiOperation({ summary: "List recent orders" })
  @Permissions(PERMISSIONS.orders.view)
  list(
    @Query("branchId") branchId: string | undefined,
    @Query("status") status: string | undefined,
    @Query("type") type: string | undefined,
    @CurrentUser() user: AuthenticatedUser
  ) {
    return this.orders.list({ branchId: scopedBranchId(user, branchId), status, type });
  }

  @Get("by-tables")
  @ApiOperation({ summary: "List active orders linked to the given tables" })
  @Permissions(PERMISSIONS.orders.view)
  listByTables(@Query("tableIds") tableIds?: string) {
    const ids = (tableIds ?? "").split(",").map((id) => id.trim()).filter(Boolean);
    return this.orders.listOrdersByTables(parseInput(tableIdsQuerySchema, ids));
  }

  @Get(":id")
  @Permissions(PERMISSIONS.orders.view)
  get(@Param("id") id: string) {
    return this.orders.get(id);
  }

  @Post()
  @ApiOperation({ summary: "Create an order (transactional, idempotent)" })
  @Permissions(PERMISSIONS.orders.create)
  create(
    @Body() body: CreateOrderInput,
    @CurrentUser() user: AuthenticatedUser,
    @Req() request: Request
  ) {
    const key = request.headers["idempotency-key"];
    const scopedBody: CreateOrderInput = {
      ...body,
      branchId: scopedBranchId(user, body.branchId) ?? body.branchId,
    };
    return this.orders.create(
      scopedBody,
      user,
      typeof key === "string" ? key : undefined,
      { ip: request.ip, userAgent: request.headers["user-agent"] }
    );
  }

  @Patch(":id/status")
  @Permissions(PERMISSIONS.orders.update)
  updateStatus(@Param("id") id: string, @Body() body: { status: string; reason?: string }, @Req() request: Request) {
    return this.orders.updateStatus(id, body.status, body.reason, { ip: request.ip, userAgent: request.headers["user-agent"] });
  }

  @Patch(":id/items/:itemId/status")
  @Permissions(PERMISSIONS.orders.update)
  updateItemStatus(
    @Param("id") id: string,
    @Param("itemId") itemId: string,
    @Body() body: { status: string },
    @CurrentUser() user: AuthenticatedUser,
    @Req() request: Request
  ) {
    return this.orders.updateItemStatus(id, itemId, body.status, {
      userId: user?.id,
      ip: request.ip,
      userAgent: request.headers["user-agent"],
    });
  }

  @Post(":id/cancel")
  @Permissions(PERMISSIONS.orders.cancel)
  cancel(@Param("id") id: string, @Req() request: Request) {
    return this.orders.cancel(id, { ip: request.ip, userAgent: request.headers["user-agent"] });
  }

  @Post(":id/link-table")
  @ApiOperation({ summary: "Link an existing order to a dining table" })
  @Permissions(PERMISSIONS.orders.update)
  linkTable(@Param("id") id: string, @Body() body: unknown, @CurrentUser() user: AuthenticatedUser) {
    return this.orders.linkTable(id, parseInput(linkTableSchema, body), { userId: user?.id });
  }

  @Post(":id/unlink-table")
  @ApiOperation({ summary: "Unlink an order from its dining table" })
  @Permissions(PERMISSIONS.orders.update)
  unlinkTable(@Param("id") id: string, @CurrentUser() user: AuthenticatedUser) {
    return this.orders.unlinkTable(id, { userId: user?.id });
  }

  @Post(":id/transfer-table")
  @ApiOperation({ summary: "Transfer an order to another dining table" })
  @Permissions(PERMISSIONS.orders.update)
  transferTable(@Param("id") id: string, @Body() body: unknown, @CurrentUser() user: AuthenticatedUser) {
    const input = parseInput(linkTableSchema, body);
    return this.orders.transferTable(id, input.tableId, { userId: user?.id });
  }

  @Get(":id/splits")
  @ApiOperation({ summary: "Get payable splits for an order" })
  @Permissions(PERMISSIONS.orders.view)
  getSplits(@Param("id") id: string) {
    return this.orders.getSplits(id);
  }

  @Post(":id/splits")
  @ApiOperation({ summary: "Split an order into payable splits" })
  @Permissions(PERMISSIONS.orders.update)
  createSplits(@Param("id") id: string, @Body() body: unknown, @CurrentUser() user: AuthenticatedUser) {
    return this.orders.createSplits(id, parseInput(createSplitsSchema, body), { userId: user?.id });
  }

  @Post(":id/splits/:splitId/settle")
  @ApiOperation({ summary: "Mark one payable split as settled" })
  @Permissions(PERMISSIONS.orders.update)
  settleSplit(
    @Param("id") id: string,
    @Param("splitId") splitId: string,
    @Body() body: unknown,
    @CurrentUser() user: AuthenticatedUser,
    @Headers("idempotency-key") idempotencyKey?: string
  ) {
    return this.orders.settleSplit(
      id,
      splitId,
      parseInput(settleSplitSchema, body),
      { userId: user?.id },
      idempotencyKey
    );
  }
}
