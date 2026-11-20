import { CanActivate, ExecutionContext, ForbiddenException, Inject, Injectable, UnauthorizedException } from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import { PrismaService } from "../../prisma/prisma.service";
import { ADMIN_ROLES, hasPermission, LEGACY_PERMISSION_MAP, permissionsForRole } from "../permissions";
import { PERMISSIONS_KEY } from "../decorators/permissions.decorator";
import type { AuthenticatedUser } from "../decorators/current-user.decorator";

@Injectable()
export class PermissionsGuard implements CanActivate {
  constructor(
    @Inject(Reflector) private readonly reflector: Reflector,
    @Inject(PrismaService) private readonly prisma: PrismaService
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const required = this.reflector.getAllAndOverride<string[]>(PERMISSIONS_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (!required?.length) return true;

    const request = context.switchToHttp().getRequest<{ user?: AuthenticatedUser }>();
    const user = request.user;
    if (!user) throw new UnauthorizedException("Unauthorized");

    const roleName = user.role?.name ?? "";
    if (ADMIN_ROLES.has(roleName) || ADMIN_ROLES.has(roleName.toUpperCase())) return true;

    const grants = [...permissionsForRole(roleName)];
    const dbPermissions = await this.prisma.rolePermission.findMany({
      where: { roleId: user.roleId },
      include: { permission: true },
    });
    for (const row of dbPermissions) {
      grants.push(row.permission.key);
      const mapped = LEGACY_PERMISSION_MAP[row.permission.key];
      if (mapped) grants.push(mapped);
    }

    const allowed = required.every((permission) => hasPermission(grants, permission));
    if (!allowed) throw new ForbiddenException("Forbidden");
    return true;
  }
}
