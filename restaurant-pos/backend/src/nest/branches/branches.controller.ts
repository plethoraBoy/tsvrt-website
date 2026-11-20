import { Body, Controller, Delete, Get, Inject, Param, Post, Put } from "@nestjs/common";
import { ApiBearerAuth, ApiOperation, ApiTags } from "@nestjs/swagger";
import { PrismaService } from "../prisma/prisma.service";
import { Permissions } from "../common/decorators/permissions.decorator";
import { PERMISSIONS } from "../common/permissions";

@ApiTags("branches")
@ApiBearerAuth()
@Controller("branches")
export class BranchesController {
  constructor(@Inject(PrismaService) private readonly prisma: PrismaService) {}

  @Get()
  @ApiOperation({ summary: "List branches" })
  @Permissions(PERMISSIONS.branches.view)
  list() {
    return this.prisma.branch.findMany({
      where: { deletedAt: null },
      include: { floors: { include: { tables: true } }, restaurant: true },
      orderBy: { name: "asc" },
    });
  }

  @Get(":id")
  @Permissions(PERMISSIONS.branches.view)
  get(@Param("id") id: string) {
    return this.prisma.branch.findUnique({
      where: { id },
      include: { floors: { include: { tables: true } }, restaurant: true },
    });
  }

  @Post()
  @Permissions(PERMISSIONS.branches.manage)
  create(@Body() body: Record<string, unknown>) {
    return this.prisma.branch.create({ data: body as any });
  }

  @Put(":id")
  @Permissions(PERMISSIONS.branches.manage)
  update(@Param("id") id: string, @Body() body: Record<string, unknown>) {
    return this.prisma.branch.update({ where: { id }, data: body as any });
  }

  @Delete(":id")
  @Permissions(PERMISSIONS.branches.manage)
  remove(@Param("id") id: string) {
    return this.prisma.branch.update({ where: { id }, data: { deletedAt: new Date() } });
  }
}
