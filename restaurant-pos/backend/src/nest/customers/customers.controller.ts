import { BadRequestException, Body, Controller, Delete, Get, Inject, Param, Post, Put, Query } from "@nestjs/common";
import { ApiBearerAuth, ApiTags } from "@nestjs/swagger";
import { PrismaService } from "../prisma/prisma.service";
import { D, str } from "../common/money";
import { Permissions } from "../common/decorators/permissions.decorator";
import { PERMISSIONS } from "../common/permissions";

@ApiTags("customers")
@ApiBearerAuth()
@Controller("customers")
export class CustomersController {
  constructor(@Inject(PrismaService) private readonly prisma: PrismaService) {}

  @Get()
  @Permissions(PERMISSIONS.customers.view)
  list(@Query("search") search?: string) {
    return this.prisma.customer.findMany({
      where: {
        deletedAt: null,
        ...(search ? { OR: [{ name: { contains: search } }, { phone: { contains: search } }] } : {}),
      },
      orderBy: { createdAt: "desc" },
      take: 100,
    });
  }

  @Get(":id")
  @Permissions(PERMISSIONS.customers.view)
  get(@Param("id") id: string) {
    return this.prisma.customer.findUnique({ where: { id }, include: { orders: true, feedback: true } });
  }

  @Post()
  @Permissions(PERMISSIONS.customers.manage)
  create(@Body() body: Record<string, unknown>) {
    return this.prisma.customer.create({ data: body as any });
  }

  @Put(":id")
  @Permissions(PERMISSIONS.customers.manage)
  update(@Param("id") id: string, @Body() body: Record<string, unknown>) {
    return this.prisma.customer.update({ where: { id }, data: body as any });
  }

  @Delete(":id")
  @Permissions(PERMISSIONS.customers.manage)
  remove(@Param("id") id: string) {
    return this.prisma.customer.update({ where: { id }, data: { deletedAt: new Date() } });
  }

  @Post(":id/loyalty")
  @Permissions(PERMISSIONS.customers.manage)
  async loyalty(@Param("id") id: string, @Body() body: { points: string | number; type: string; orderId?: string }) {
    const points = D(body.points);
    if (points.lte(0)) throw new BadRequestException("Loyalty points must be positive");
    if (body.type !== "EARN" && body.type !== "REDEEM") {
      throw new BadRequestException("Loyalty type must be EARN or REDEEM");
    }

    const customer = await this.prisma.customer.findFirst({ where: { id, deletedAt: null } });
    if (!customer) throw new BadRequestException("Customer not found");
    if (body.type === "REDEEM" && D(customer.loyaltyPoints).lt(points)) {
      throw new BadRequestException("Insufficient loyalty points");
    }
    if (body.orderId) {
      const order = await this.prisma.order.findUnique({ where: { id: body.orderId }, select: { id: true } });
      if (!order) throw new BadRequestException("Order not found");
    }

    const delta = body.type === "EARN" ? points : points.negated();
    const [updated] = await this.prisma.$transaction([
      this.prisma.customer.update({ where: { id }, data: { loyaltyPoints: { increment: str(delta) } } }),
      this.prisma.loyaltyTransaction.create({
        data: { customerId: id, points: str(points), type: body.type, orderId: body.orderId ?? null },
      }),
    ]);
    return updated;
  }

  @Post("feedback")
  @Permissions(PERMISSIONS.customers.manage)
  async feedback(@Body() body: { customerId?: string; orderId?: string; rating: number; comment?: string }) {
    const rating = Number(body.rating);
    if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
      throw new BadRequestException("Rating must be an integer from 1 to 5");
    }
    const comment = typeof body.comment === "string" ? body.comment.trim() : "";
    if (!comment) throw new BadRequestException("Comment is required");

    if (body.customerId) {
      const customer = await this.prisma.customer.findFirst({ where: { id: body.customerId, deletedAt: null }, select: { id: true } });
      if (!customer) throw new BadRequestException("Customer not found");
    }
    if (body.orderId) {
      const order = await this.prisma.order.findUnique({ where: { id: body.orderId }, select: { id: true } });
      if (!order) throw new BadRequestException("Order not found");
    }

    return this.prisma.feedback.create({
      data: { customerId: body.customerId ?? null, orderId: body.orderId ?? null, rating, comment },
    });
  }
}
