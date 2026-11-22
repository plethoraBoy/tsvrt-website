import { BadRequestException, Body, ConflictException, Controller, Delete, ForbiddenException, Get, Inject, NotFoundException, Param, Post, Put, Query } from "@nestjs/common";
import { ApiBearerAuth, ApiOperation, ApiTags } from "@nestjs/swagger";
import { UsersService } from "./users.service";
import { PrismaService } from "../prisma/prisma.service";
import { Permissions } from "../common/decorators/permissions.decorator";
import { CurrentUser, type AuthenticatedUser } from "../common/decorators/current-user.decorator";
import { ADMIN_ROLES, isSuperAdminRole, PERMISSIONS } from "../common/permissions";
import { scopedBranchId } from "../common/branch-scope";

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
  @Permissions(PERMISSIONS.staff.create)
  async create(@Body() body: Record<string, unknown>, @CurrentUser() user: AuthenticatedUser) {
    await this.assertRoleAssignable(body.roleId, user);
    return this.users.create(body, user?.id);
  }

  @Put(":id")
  @Permissions(PERMISSIONS.staff.update)
  async update(@Param("id") id: string, @Body() body: Record<string, unknown>, @CurrentUser() user: AuthenticatedUser) {
    await this.assertManageable(id, user);
    await this.assertRoleAssignable(body.roleId, user);
    return this.users.update(id, body, user?.id);
  }

  @Delete(":id")
  @Permissions(PERMISSIONS.staff.delete)
  async remove(@Param("id") id: string, @CurrentUser() user: AuthenticatedUser) {
    await this.assertManageable(id, user);
    return this.users.remove(id, user?.id);
  }

  @Get("shifts")
  @Permissions(PERMISSIONS.staff.view)
  shifts(@Query("branchId") branchId: string | undefined, @CurrentUser() user: AuthenticatedUser) {
    return this.users.shifts(scopedBranchId(user, branchId));
  }

  @Post("shifts")
  @Permissions(PERMISSIONS.staff.manage)
  createShift(@Body() body: Record<string, unknown>, @CurrentUser() user: AuthenticatedUser) {
    const branchId = scopedBranchId(user, typeof body.branchId === "string" ? body.branchId : undefined);
    return this.prisma.shift.create({ data: { ...body, branchId } as any });
  }

  @Put("shifts/:id")
  @Permissions(PERMISSIONS.staff.manage)
  updateShift(@Param("id") id: string, @Body() body: Record<string, unknown>, @CurrentUser() user: AuthenticatedUser) {
    const branchId = scopedBranchId(user, typeof body.branchId === "string" ? body.branchId : undefined);
    return this.prisma.shift.update({ where: { id }, data: branchId ? { ...body, branchId } : body as any });
  }

  @Get("attendance")
  @Permissions(PERMISSIONS.staff.view)
  attendance(@Query("userId") userId?: string) {
    return this.users.attendance(userId);
  }

  @Post("attendance/clock-in")
  @Permissions(PERMISSIONS.staff.view)
  async clockIn(@Body() body: { userId?: string; clockIn?: string }, @CurrentUser() user: AuthenticatedUser) {
    const role = user?.role?.name ?? "";
    const isAdmin = ADMIN_ROLES.has(role) || ADMIN_ROLES.has(role.toUpperCase());
    const userId = isAdmin ? body.userId || user?.id : user?.id;
    if (!userId) throw new BadRequestException("A userId is required");
    const open = await this.prisma.attendance.findFirst({ where: { userId, clockOut: null } });
    if (open) throw new ConflictException("Staff member is already clocked in");
    return this.prisma.attendance.create({
      data: { userId, clockIn: body.clockIn ? new Date(body.clockIn) : new Date() },
    });
  }

  @Post("attendance/:id/clock-out")
  @Permissions(PERMISSIONS.staff.view)
  async clockOut(@Param("id") id: string, @CurrentUser() user: AuthenticatedUser) {
    const record = await this.prisma.attendance.findUnique({ where: { id } });
    if (!record) throw new BadRequestException("Attendance record not found");
    const role = user?.role?.name ?? "";
    const isAdmin = ADMIN_ROLES.has(role) || ADMIN_ROLES.has(role.toUpperCase());
    if (!isAdmin && record.userId !== user?.id) throw new ForbiddenException("Cannot clock out another staff member");
    if (record.clockOut) throw new ConflictException("Attendance record is already clocked out");
    return this.prisma.attendance.update({ where: { id }, data: { clockOut: new Date() } });
  }

  private async assertRoleAssignable(roleId: unknown, actor: AuthenticatedUser) {
    if (typeof roleId !== "string" || !roleId) return;
    const role = await this.prisma.role.findUnique({ where: { id: roleId } });
    if (role && isSuperAdminRole(role.name) && !isSuperAdminRole(actor?.role?.name)) {
      throw new ForbiddenException("Only a superadmin can assign the superadmin role");
    }
  }

  private async assertManageable(id: string, actor: AuthenticatedUser) {
    if (id === actor?.id) throw new ForbiddenException("Use your profile settings to change your own account");
    const target = await this.prisma.user.findUnique({ where: { id }, include: { role: true } });
    if (!target) throw new NotFoundException("Staff member not found");
    if (isSuperAdminRole(target.role?.name) && !isSuperAdminRole(actor?.role?.name)) {
      throw new ForbiddenException("Only a superadmin can manage a superadmin account");
    }
  }
}
