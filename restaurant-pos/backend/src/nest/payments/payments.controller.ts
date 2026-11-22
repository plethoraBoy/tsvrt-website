import { BadRequestException, Body, Controller, Get, Header, Headers, Inject, Param, Post, Put, Query, Req } from "@nestjs/common";
import { ApiBearerAuth, ApiOperation, ApiProduces, ApiTags } from "@nestjs/swagger";
import type { Request } from "express";
import { PaymentsService, type RecordPaymentInput } from "./payments.service";
import { ReceiptExportService, type ReceiptRequestOptions } from "./receipt-export.service";
import type { InvoiceFormat, PaperWidth } from "./receipt-export.types";
import { resolveReceiptLabels } from "./receipt-labels";
import { PrismaService } from "../prisma/prisma.service";
import { CurrentUser, type AuthenticatedUser } from "../common/decorators/current-user.decorator";
import { Permissions } from "../common/decorators/permissions.decorator";
import { PERMISSIONS } from "../common/permissions";

function parsePdfFormat(value: string | undefined): InvoiceFormat {
  if (value === undefined || value === "" || value === "a4") return "a4";
  if (value === "58mm" || value === "80mm") return value;
  throw new BadRequestException("format must be a4, 58mm or 80mm");
}

function parseThermalFormat(value: string | undefined): PaperWidth {
  if (value === undefined || value === "" || value === "80mm") return "80mm";
  if (value === "58mm") return value;
  throw new BadRequestException("format must be 58mm or 80mm");
}

function toOptions(placeOfSupply: string | undefined, hsnSac: string | undefined, phone?: string): ReceiptRequestOptions {
  return {
    ...(placeOfSupply ? { placeOfSupply } : {}),
    ...(hsnSac ? { hsnSac } : {}),
    ...(phone ? { phone } : {}),
  };
}

@ApiTags("payments-and-invoices")
@ApiBearerAuth()
@Controller("payments")
export class PaymentsController {
  constructor(@Inject(PaymentsService) private readonly payments: PaymentsService) {}

  @Post()
  @ApiOperation({ summary: "Record a payment with Idempotency-Key replay protection" })
  @Permissions(PERMISSIONS.payments.create)
  async record(@Body() body: RecordPaymentInput, @CurrentUser() user: AuthenticatedUser, @Req() request: Request) {
    await this.payments.assertOrderAccess(body.orderId, user);
    const key = request.headers["idempotency-key"];
    return this.payments.record(body, typeof key === "string" ? key : undefined, user, {
      ip: request.ip,
      userAgent: request.headers["user-agent"],
    });
  }

  @Get("order/:orderId")
  @Permissions(PERMISSIONS.payments.view)
  async list(@Param("orderId") orderId: string, @CurrentUser() user: AuthenticatedUser) {
    await this.payments.assertOrderAccess(orderId, user);
    return this.payments.list(orderId);
  }

  @Get("refunds")
  @Permissions(PERMISSIONS.payments.view)
  async listRefunds(@Query("orderId") orderId: string | undefined, @CurrentUser() user: AuthenticatedUser) {
    if (orderId) await this.payments.assertOrderAccess(orderId, user);
    return this.payments.listRefunds(orderId, user);
  }

  @Post("refund")
  @ApiOperation({ summary: "Refund a payment with Idempotency-Key replay protection" })
  @Permissions(PERMISSIONS.payments.refund)
  async refund(
    @Body() body: { orderId: string; amount: string | number; reason: string },
    @CurrentUser() user: AuthenticatedUser,
    @Headers("idempotency-key") idempotencyKey?: string
  ) {
    await this.payments.assertOrderAccess(body.orderId, user);
    return this.payments.refund(body, user, idempotencyKey);
  }

  @Get("tax-configs")
  @Permissions(PERMISSIONS.payments.view)
  taxConfigs() {
    return this.payments.taxConfigs();
  }

  @Post("tax-configs")
  @Permissions(PERMISSIONS.settings.manage)
  createTaxConfig(@Body() body: Record<string, unknown>) {
    return this.payments.createTaxConfig(body);
  }

  @Put("tax-configs/:id")
  @Permissions(PERMISSIONS.settings.manage)
  updateTaxConfig(@Param("id") id: string, @Body() body: Record<string, unknown>) {
    return this.payments.updateTaxConfig(id, body);
  }

  @Get("discounts")
  @Permissions(PERMISSIONS.payments.view)
  discounts() {
    return this.payments.discounts();
  }

  @Post("discounts")
  @Permissions(PERMISSIONS.settings.manage)
  createDiscount(@Body() body: Record<string, unknown>) {
    return this.payments.createDiscount(body);
  }
}

@ApiTags("payments-and-invoices")
@ApiBearerAuth()
@Controller("invoices")
export class InvoicesController {
  constructor(
    @Inject(PrismaService) private readonly prisma: PrismaService,
    @Inject(ReceiptExportService) private readonly receipts: ReceiptExportService
  ) {}

  @Get(":id")
  @Permissions(PERMISSIONS.payments.view)
  get(@Param("id") id: string) {
    return this.prisma.invoice.findUnique({ where: { id }, include: { order: true } });
  }

  @Get("order/:orderId")
  @Permissions(PERMISSIONS.payments.view)
  byOrder(@Param("orderId") orderId: string) {
    return this.prisma.invoice.findUnique({ where: { orderId }, include: { order: true } });
  }

  @Get(":id/pdf")
  @ApiOperation({ summary: "Render a GST invoice as A4, 58mm or 80mm PDF bytes" })
  @ApiProduces("application/pdf")
  @Header("Content-Type", "application/pdf")
  @Header("Content-Disposition", 'inline; filename="invoice.pdf"')
  @Permissions(PERMISSIONS.payments.view)
  async pdf(
    @Param("id") id: string,
    @Query("format") format?: string,
    @Query("labels") labels?: string,
    @Query("placeOfSupply") placeOfSupply?: string,
    @Query("hsnSac") hsnSac?: string,
    @Query("locale") locale?: string,
    @Headers("accept-language") acceptLanguage?: string,
    @Req() request?: Request
  ): Promise<Buffer> {
    return this.receipts.renderPdf(
      id,
      parsePdfFormat(format),
      resolveReceiptLabels(labels, acceptLanguage, locale, request),
      toOptions(placeOfSupply, hsnSac)
    );
  }

  @Get(":id/receipt")
  @ApiOperation({ summary: "Render a plain-text ESC-POS-ready 58mm or 80mm receipt" })
  @ApiProduces("text/plain")
  @Header("Content-Type", "text/plain; charset=utf-8")
  @Permissions(PERMISSIONS.payments.view)
  async receipt(
    @Param("id") id: string,
    @Query("format") format?: string,
    @Query("labels") labels?: string,
    @Query("placeOfSupply") placeOfSupply?: string,
    @Query("hsnSac") hsnSac?: string,
    @Query("locale") locale?: string,
    @Headers("accept-language") acceptLanguage?: string,
    @Req() request?: Request
  ): Promise<string> {
    return this.receipts.renderReceipt(
      id,
      parseThermalFormat(format),
      resolveReceiptLabels(labels, acceptLanguage, locale, request),
      toOptions(placeOfSupply, hsnSac)
    );
  }

  @Get(":id/share/whatsapp")
  @ApiOperation({ summary: "Build a WhatsApp share link for an invoice" })
  @Permissions(PERMISSIONS.payments.view)
  async shareWhatsapp(
    @Param("id") id: string,
    @Query("labels") labels?: string,
    @Query("phone") phone?: string,
    @Query("placeOfSupply") placeOfSupply?: string,
    @Query("hsnSac") hsnSac?: string,
    @Query("locale") locale?: string,
    @Headers("accept-language") acceptLanguage?: string,
    @Req() request?: Request
  ): Promise<{ url: string }> {
    const url = await this.receipts.buildShareUrl(
      id,
      resolveReceiptLabels(labels, acceptLanguage, locale, request),
      toOptions(placeOfSupply, hsnSac, phone)
    );
    return { url };
  }
}
