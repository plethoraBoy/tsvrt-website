import { Inject, Injectable, UnauthorizedException } from "@nestjs/common";
import { createHash, randomUUID } from "crypto";
import bcrypt from "bcryptjs";
import { signAccess, signRefresh, verifyAccess, verifyRefresh } from "../../utils/jwt.js";
import { PrismaService } from "../prisma/prisma.service";
import { AuditService, AuditContext } from "../audit/audit.service";

const REFRESH_TTL_MS = 7 * 24 * 60 * 60 * 1000;

interface AccessPayload {
  sub: string;
  role: string;
  branchId: string | null;
}

interface RefreshPayload extends AccessPayload {
  jti: string;
}

export interface AuthResponse {
  user: {
    id: string;
    name: string;
    email: string;
    role: string;
    branchId: string | null;
    branchName: string | null;
  };
  accessToken: string;
  refreshToken: string;
}

@Injectable()
export class AuthService {
  constructor(
    @Inject(PrismaService) private readonly prisma: PrismaService,
    @Inject(AuditService) private readonly audit: AuditService
  ) {}

  private hash(token: string): string {
    return createHash("sha256").update(token).digest("hex");
  }

  private accessPayload(user: { id: string; role: { name: string }; branchId: string | null }): AccessPayload {
    return { sub: user.id, role: user.role.name, branchId: user.branchId };
  }

  private async issueTokenPair(user: { id: string; role: { name: string }; branchId: string | null }, familyId: string, context: AuditContext) {
    const payload = this.accessPayload(user);
    const jti = randomUUID();
    const refreshToken = signRefresh({ ...payload, jti });
    await this.prisma.refreshToken.create({
      data: {
        userId: user.id,
        jti,
        tokenHash: this.hash(refreshToken),
        familyId,
        expiresAt: new Date(Date.now() + REFRESH_TTL_MS),
        ip: context.ip ?? null,
        userAgent: context.userAgent ?? null,
      },
    });
    return { accessToken: signAccess(payload), refreshToken };
  }

  async login(email: string, password: string, context: AuditContext = {}): Promise<AuthResponse> {
    const user = await this.prisma.user.findUnique({
      where: { email: email.trim().toLowerCase() },
      include: { role: true, branch: true },
    });
    if (!user || !user.active || user.deletedAt) throw new UnauthorizedException("Invalid credentials");
    const matches = await bcrypt.compare(password, user.passwordHash);
    if (!matches) throw new UnauthorizedException("Invalid credentials");

    const familyId = randomUUID();
    const tokens = await this.issueTokenPair(user, familyId, context);
    await this.prisma.user.update({ where: { id: user.id }, data: { lastLoginAt: new Date() } });
    await this.audit.record("LOGIN", "User", user.id, { email: user.email }, { ...context, userId: user.id });

    return {
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role.name,
        branchId: user.branchId,
        branchName: user.branch?.name ?? null,
      },
      ...tokens,
    };
  }

  async refresh(refreshToken: string, context: AuditContext = {}): Promise<{ accessToken: string; refreshToken: string }> {
    let payload: RefreshPayload;
    try {
      payload = verifyRefresh(refreshToken) as RefreshPayload;
      if (!payload.sub || !payload.jti) throw new Error("invalid payload");
    } catch {
      throw new UnauthorizedException("Invalid refresh token");
    }

    const tokenHash = this.hash(refreshToken);
    const [byJti, byHash] = await Promise.all([
      this.prisma.refreshToken.findUnique({ where: { jti: payload.jti } }),
      this.prisma.refreshToken.findUnique({ where: { tokenHash } }),
    ]);
    const record = byJti ?? byHash;
    if (!record) throw new UnauthorizedException("Invalid refresh token");

    // Persisted hash differs or token was already used => family compromise.
    if (record.tokenHash !== tokenHash || record.revokedAt || record.expiresAt.getTime() < Date.now()) {
      await this.revokeFamily(record.familyId);
      throw new UnauthorizedException("Refresh token reuse detected");
    }

    const user = await this.prisma.user.findFirst({
      where: { id: record.userId, active: true, deletedAt: null },
      include: { role: true, branch: true },
    });
    if (!user) {
      await this.revokeFamily(record.familyId);
      throw new UnauthorizedException("Invalid refresh token");
    }

    // Rotate inside a transaction so a concurrent reuse cannot both succeed.
    const rotated = await this.prisma.$transaction(async (tx) => {
      const current = await tx.refreshToken.findUnique({ where: { id: record.id } });
      if (!current || current.revokedAt) {
        await tx.refreshToken.updateMany({ where: { familyId: record.familyId }, data: { revokedAt: new Date() } });
        return null;
      }
      await tx.refreshToken.update({ where: { id: record.id }, data: { revokedAt: new Date() } });
      const jti = randomUUID();
      const nextToken = signRefresh({ ...this.accessPayload(user), jti });
      await tx.refreshToken.create({
        data: {
          userId: user.id,
          jti,
          tokenHash: this.hash(nextToken),
          familyId: record.familyId,
          expiresAt: new Date(Date.now() + REFRESH_TTL_MS),
          ip: context.ip ?? null,
          userAgent: context.userAgent ?? null,
        },
      });
      return { accessToken: signAccess(this.accessPayload(user)), refreshToken: nextToken };
    });

    if (!rotated) throw new UnauthorizedException("Refresh token reuse detected");
    return rotated;
  }

  async logout(refreshToken: string): Promise<{ success: true }> {
    try {
      const payload = verifyRefresh(refreshToken) as RefreshPayload;
      const record = await this.prisma.refreshToken.findUnique({ where: { jti: payload.jti } });
      if (record && record.tokenHash === this.hash(refreshToken)) await this.revokeFamily(record.familyId);
    } catch {
      // Logout is idempotent even for an invalid token.
    }
    return { success: true };
  }

  private async revokeFamily(familyId: string): Promise<void> {
    await this.prisma.refreshToken.updateMany({ where: { familyId, revokedAt: null }, data: { revokedAt: new Date() } });
  }

  verifyAccess(token: string) {
    return verifyAccess(token);
  }
}
