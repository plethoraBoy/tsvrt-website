import { Inject, Injectable, NotFoundException } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";
import { parseJsonValue, serializeJsonValue } from "../common/json-value";

export interface SettingRecord {
  key: string;
  value: unknown;
}

@Injectable()
export class SettingsService {
  constructor(@Inject(PrismaService) private readonly prisma: PrismaService) {}

  private toRecord(setting: { key: string; value: string }): SettingRecord {
    return { key: setting.key, value: parseJsonValue(setting.value) };
  }

  async list(key?: string): Promise<SettingRecord | SettingRecord[]> {
    if (key) {
      const setting = await this.prisma.setting.findUnique({ where: { key } });
      if (!setting) throw new NotFoundException(`Setting ${key} not found`);
      return this.toRecord(setting);
    }
    const settings = await this.prisma.setting.findMany({ orderBy: { key: "asc" } });
    return settings.map((setting) => this.toRecord(setting));
  }

  async upsert(key: string, value: unknown): Promise<SettingRecord> {
    const encoded = serializeJsonValue(value);
    const setting = await this.prisma.setting.upsert({
      where: { key },
      update: { value: encoded },
      create: { key, value: encoded },
    });
    return this.toRecord(setting);
  }
}
