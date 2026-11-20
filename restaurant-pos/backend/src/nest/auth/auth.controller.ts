import { Body, Controller, Get, HttpCode, HttpStatus, Inject, Post, Req, ValidationPipe } from "@nestjs/common";
import { ApiBearerAuth, ApiOperation, ApiTags } from "@nestjs/swagger";
import type { Request } from "express";
import { AuthService } from "./auth.service";
import { LoginDto, RefreshDto } from "./dto/auth.dto";
import { Public } from "../common/decorators/public.decorator";
import { CurrentUser, type AuthenticatedUser } from "../common/decorators/current-user.decorator";

@ApiTags("auth")
@Controller("auth")
export class AuthController {
  constructor(@Inject(AuthService) private readonly auth: AuthService) {}

  @Public()
  @Post("login")
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: "Issue access + rotating refresh token" })
  login(@Body(new ValidationPipe({ whitelist: true })) body: LoginDto, @Req() request: Request) {
    return this.auth.login(body.email, body.password, {
      ip: request.ip,
      userAgent: request.headers["user-agent"],
    });
  }

  @Public()
  @Post("refresh")
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: "Rotate a refresh token (reuse revokes the token family)" })
  refresh(@Body(new ValidationPipe({ whitelist: true })) body: RefreshDto, @Req() request: Request) {
    return this.auth.refresh(body.refreshToken, {
      ip: request.ip,
      userAgent: request.headers["user-agent"],
    });
  }

  @Public()
  @Post("logout")
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: "Revoke the whole refresh-token family" })
  logout(@Body(new ValidationPipe({ whitelist: true })) body: RefreshDto) {
    return this.auth.logout(body.refreshToken);
  }

  @Get("me")
  @ApiBearerAuth()
  @ApiOperation({ summary: "Current authenticated user" })
  me(@CurrentUser() user: AuthenticatedUser) {
    return { user };
  }
}
