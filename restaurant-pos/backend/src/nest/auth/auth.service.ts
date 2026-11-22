import { BadRequestException, Inject, Injectable, Logger, UnauthorizedException } from "@nestjs/common";
import { createHash, randomInt, randomUUID } from "crypto";
import { comparePassword, hashPassword } from "../../utils/password.js";
import { normalizeLoginIdentifier } from "../../utils/user-identifier.js";
import { signAccess, signRefresh, verifyAccess, verifyRefresh } from "../../utils/jwt.js";
import { PrismaService } from "../prisma/prisma.service";
import { AuditService, AuditContext } from "../audit/audit.service";
import { MailService } from "../mail/mail.service";
import { resolveEffectivePermissions } from "../common/effective-permissions";
import type { AuthenticatedUser } from "../common/decorators/current-user.decorator";
import { toPublicUser } from "../../utils/public-user.js";

const REFRESH_TTL_MS = 7 * 24 * 60 * 60 * 1000;
const OTP_TTL_MS = 10 * 60 * 1000;
const OTP_RESEND_COOLDOWN_MS = 60 * 1000;
const OTP_MAX_ATTEMPTS = 5;
const PASSWORD_RESET_RESULT = { success: true as const };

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
    username: string | null;
    role: string;
    branchId: string | null;
    branchName: string | null;
    permissions: string[];
  };
  accessToken: string;
  refreshToken: string;
}

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    @Inject(PrismaService) private readonly prisma: PrismaService,
    @Inject(AuditService) private readonly audit: AuditService,
    @Inject(MailService) private readonly mail: MailService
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

  /**
   * Look up by the single login field. Both the raw and normalized values are
   * checked so accounts created before email normalization still sign in.
   */
  private findLoginUser(identifier: string) {
    const normalized = normalizeLoginIdentifier(identifier);
    const raw = identifier.trim();
    return this.prisma.user.findFirst({
      where: {
        active: true,
        deletedAt: null,
        OR: [
          ...(raw ? [{ email: raw }] : []),
          { email: normalized },
          { username: normalized },
        ],
      },
      include: { role: true, branch: true },
    });
  }

  async login(identifier: string, password: string, context: AuditContext = {}): Promise<AuthResponse> {
    const user = await this.findLoginUser(identifier);
    if (!user) throw new UnauthorizedException("Invalid credentials");
    const matches = await comparePassword(password, user.passwordHash);
    if (!matches) throw new UnauthorizedException("Invalid credentials");

    const familyId = randomUUID();
    const tokens = await this.issueTokenPair(user, familyId, context);
    await this.prisma.user.update({ where: { id: user.id }, data: { lastLoginAt: new Date() } });
    await this.audit.record("LOGIN", "User", user.id, { identifier: normalizeLoginIdentifier(identifier) }, { ...context, userId: user.id });

    return {
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        username: user.username ?? null,
        role: user.role.name,
        branchId: user.branchId,
        branchName: user.branch?.name ?? null,
        permissions: await resolveEffectivePermissions(this.prisma, user.roleId, user.role.name),
      },
      ...tokens,
    };
  }

  /** Returns the same result whether or not the account exists (no enumeration). */
  async requestPasswordReset(email: string, context: AuditContext = {}): Promise<{ success: true }> {
    const normalized = normalizeLoginIdentifier(email);
    const user = await this.prisma.user.findFirst({
      where: { active: true, deletedAt: null, OR: [{ email }, { email: normalized }] },
    });
    if (!user) return PASSWORD_RESET_RESULT;

    const recent = await this.prisma.passwordResetOtp.findFirst({
      where: { userId: user.id, createdAt: { gte: new Date(Date.now() - OTP_RESEND_COOLDOWN_MS) } },
    });
    if (recent) return PASSWORD_RESET_RESULT;

    await this.prisma.passwordResetOtp.updateMany({
      where: { userId: user.id, usedAt: null },
      data: { usedAt: new Date() },
    });

    const code = String(randomInt(0, 1_000_000)).padStart(6, "0");
    const record = await this.prisma.passwordResetOtp.create({
      data: {
        userId: user.id,
        email: normalized,
        codeHash: await hashPassword(code),
        expiresAt: new Date(Date.now() + OTP_TTL_MS),
      },
    });

    try {
      await this.mail.sendPasswordResetOtp(user.email, code);
      await this.audit.record("PASSWORD_RESET_REQUESTED", "User", user.id, { email: normalized }, { ...context, userId: user.id });
    } catch (error) {
      // Do not leave an undeliverable code active; the user can request another.
      await this.prisma.passwordResetOtp.update({ where: { id: record.id }, data: { usedAt: new Date() } });
      this.logger.error(`Could not deliver password reset code to ${normalized}: ${String(error)}`);
    }

    return PASSWORD_RESET_RESULT;
  }

  async confirmPasswordReset(email: string, otp: string, newPassword: string, context: AuditContext = {}): Promise<{ success: true }> {
    const invalid = new BadRequestException("validation.passwordReset.invalid");
    const normalized = normalizeLoginIdentifier(email);
    const user = await this.prisma.user.findFirst({
      where: { active: true, deletedAt: null, OR: [{ email }, { email: normalized }] },
    });
    if (!user) throw invalid;

    const record = await this.prisma.passwordResetOtp.findFirst({
      where: {
        userId: user.id,
        email: normalized,
        usedAt: null,
        expiresAt: { gt: new Date() },
      },
      orderBy: { createdAt: "desc" },
    });
    if (!record || record.attempts >= OTP_MAX_ATTEMPTS) throw invalid;

    if (!(await comparePassword(otp, record.codeHash))) {
      await this.prisma.passwordResetOtp.update({ where: { id: record.id }, data: { attempts: { increment: 1 } } });
      throw invalid;
    }

    const claimed = await this.prisma.$transaction(async (tx) => {
      const update = await tx.passwordResetOtp.updateMany({
        where: { id: record.id, usedAt: null },
        data: { usedAt: new Date() },
      });
      if (update.count !== 1) return false;
      await tx.user.update({ where: { id: user.id }, data: { passwordHash: await hashPassword(newPassword) } });
      // A password reset ends all existing sessions for this staff member.
      await tx.refreshToken.updateMany({ where: { userId: user.id, revokedAt: null }, data: { revokedAt: new Date() } });
      return true;
    });
    if (!claimed) throw invalid;

    await this.audit.record("PASSWORD_RESET_COMPLETED", "User", user.id, { email: normalized }, { ...context, userId: user.id });
    return PASSWORD_RESET_RESULT;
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

  async me(user: AuthenticatedUser) {
    const publicUser = toPublicUser(user);
    return {
      user: {
        ...publicUser,
        permissions: await resolveEffectivePermissions(this.prisma, user.roleId, publicUser.role),
      },
    };
  }

  verifyAccess(token: string) {
    return verifyAccess(token);
  }
}
