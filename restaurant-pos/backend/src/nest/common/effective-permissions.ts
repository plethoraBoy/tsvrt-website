import type { PrismaService } from "../prisma/prisma.service";
import {
  ADMIN_ONLY_PERMISSIONS,
  ALL_PERMISSION_KEYS,
  isSuperAdminRole,
  LEGACY_PERMISSION_MAP,
  PERMISSION_ALIASES,
  permissionsForRole,
} from "./permissions";

/**
 * Single source of truth for "what can this user actually do".
 *
 * Grants come from both the static role matrix and the DB role-permission rows
 * managed by the role management screen. Admin-only permissions are stripped
 * from everyone except superadmins, even if a stale DB row grants them.
 */
export async function resolveEffectivePermissions(
  prisma: PrismaService,
  roleId: string | undefined | null,
  roleName: string | null | undefined,
): Promise<string[]> {
  const isSuperAdmin = isSuperAdminRole(roleName);
  const rolePermissions = roleId
    ? await prisma.rolePermission.findMany({
        where: { roleId },
        include: { permission: true },
      })
    : [];

  const rawGrants: string[] = [...permissionsForRole(roleName ?? "")];
  for (const row of rolePermissions) {
    rawGrants.push(row.permission.key);
    const legacy = LEGACY_PERMISSION_MAP[row.permission.key];
    if (legacy) rawGrants.push(legacy);
  }

  const effective = new Set<string>();
  for (const grant of rawGrants) {
    if (grant === "*") {
      for (const permission of ALL_PERMISSION_KEYS) {
        if (isSuperAdmin || !ADMIN_ONLY_PERMISSIONS.has(permission)) effective.add(permission);
      }
      // Only a real superadmin gets the wildcard itself; otherwise it would
      // bypass the admin-only checks in PermissionsGuard.
      if (isSuperAdmin) effective.add("*");
      continue;
    }
    if (!isSuperAdmin && ADMIN_ONLY_PERMISSIONS.has(grant)) continue;
    effective.add(grant);
    for (const alias of PERMISSION_ALIASES[grant] ?? []) effective.add(alias);
  }

  return [...effective];
}
