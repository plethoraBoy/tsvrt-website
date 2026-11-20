import { BadRequestException, Body, ConflictException, Controller, Delete, Get, Inject, Param, Post, Put, Query } from "@nestjs/common";
import { ApiBearerAuth, ApiOperation, ApiTags } from "@nestjs/swagger";
import { UsersService } from "./users.service";
import { PrismaService } from "../prisma/prisma.service";
import { Permissions } from "../common/decorators/permissions.decorator";
import { CurrentUser, type AuthenticatedUser } from "../common/decorators/current-user.decorator";
import { PERMISSIONS } from "../common/permissions";

@ApiTags("users")
@ApiBearerAuth()
@Controller("users")
export class UsersController {
  constructor(@Inject(UsersService) private readonly users: UsersService, @Inject(PrismaService) private readonly prisma: PrismaService) {}

  @Get()
  @ApiOperation({ summary: "List staff" })
  @Permissions(PERMISSIONS.staff.view)
  list(@Query("branchId") branchId?: string) {
    return this.users.list(branchId);
  }

  @Get("roles")
  @Permissions(PERMISSIONS.staff.view)
  roles() {
    return this.users.roles();
  }

  @Post()
  @Permissions(PERMISSIONS.staff.manage)
  create(@Body() body: Record<string, unknown>, @CurrentUser() user: AuthenticatedUser) {
    return this.users.create(body, user?.id);
  }

  @Put(":id")
  @Permissions(PERMISSIONS.staff.manage)
  update(@Param("id") id: string, @Body() body: Record<string, unknown>, @CurrentUser() user: AuthenticatedUser) {
    return this.users.update(id, body, user?.id);
  }

  @Delete(":id")
  @Permissions(PERMISSIONS.staff.manage)
  remove(@Param("id") id: string, @CurrentUser() user: AuthenticatedUser) {
    return this.users.remove(id, user?.id);
  }

  @Get("shifts")
  shifts(@Query("branchId") branchId?: string) {
    return this.users.shifts(branchId);
  }

  @Post("shifts")
  createShift(@Body() body: Record<string, unknown>) {
    return this.prisma.shift.create({ data: body as any });
  }

  @Put("shifts/:id")
  updateShift(@Param("id") id: string, @Body() body: Record<string, unknown>) {
    return this.prisma.shift.update({ where: { id }, data: body as any });
  }

  @Get("attendance")
  attendance(@Query("userId") userId?: string) {
    return this.users.attendance(userId);
  }

  @Post("attendance/clock-in")
  async clockIn(@Body() body: { userId?: string; clockIn?: string }, @CurrentUser() user: AuthenticatedUser) {
    const userId = body.userId || user?.id;
    if (!userId) throw new BadRequestException("A userId is required");
    const open = await this.prisma.attendance.findFirst({ where: { userId, clockOut: null } });
    if (open) throw new ConflictException("Staff member is already clocked in");
    return this.prisma.attendance.create({
      data: { userId, clockIn: body.clockIn ? new Date(body.clockIn) : new Date() },
    });
  }

  @Post("attendance/:id/clock-out")
  async clockOut(@Param("id") id: string) {
    const record = await this.prisma.attendance.findUnique({ where: { id } });
    if (!record) throw new BadRequestException("Attendance record not found");
    if (record.clockOut) throw new ConflictException("Attendance record is already clocked out");
    return this.prisma.attendance.update({ where: { id }, data: { clockOut: new Date() } });
  }
}
