import { BadRequestException, Body, Controller, Get, Inject, Param, Put, Query } from "@nestjs/common";
import { ApiBearerAuth, ApiOperation, ApiTags } from "@nestjs/swagger";
import { Permissions } from "../common/decorators/permissions.decorator";
import { PERMISSIONS } from "../common/permissions";
import { parseBody } from "../common/input-validation";
import { settingUpsertSchema } from "../common/write-schemas";
import { SettingsService } from "./settings.service";

@ApiTags("settings")
@ApiBearerAuth()
@Controller("settings")
export class SettingsController {
  constructor(@Inject(SettingsService) private readonly settings: SettingsService) {}

  @Get()
  @ApiOperation({ summary: "List settings, or filter to a single key" })
  @Permissions(PERMISSIONS.settings.view)
  list(@Query("key") key?: string) {
    return this.settings.list(key);
  }

  @Put(":key")
  @ApiOperation({ summary: "Create or replace a JSON setting value" })
  @Permissions(PERMISSIONS.settings.manage)
  upsert(@Param("key") key: string, @Body() body: unknown) {
    if (!body || typeof body !== "object" || !("value" in body)) throw new BadRequestException("value is required");
    const input = parseBody(settingUpsertSchema, body);
    return this.settings.upsert(key, input.value);
  }
}
