import { Body, Controller, Delete, Get, Inject, Param, Post, Put, Query } from "@nestjs/common";
import { ApiBearerAuth, ApiOperation, ApiTags } from "@nestjs/swagger";
import { Prisma } from "@prisma/client";
import { PrismaService } from "../prisma/prisma.service";
import { Permissions } from "../common/decorators/permissions.decorator";
import { PERMISSIONS } from "../common/permissions";

type BodyValues = Record<string, unknown>;

@ApiTags("menu")
@ApiBearerAuth()
@Controller("categories")
export class CategoriesController {
  constructor(@Inject(PrismaService) private readonly prisma: PrismaService) {}

  @Get()
  @Permissions(PERMISSIONS.menu.view)
  list() {
    return this.prisma.menuCategory.findMany({
      where: { deletedAt: null },
      include: { children: true, items: true },
      orderBy: { sortOrder: "asc" },
    });
  }

  @Post()
  @Permissions(PERMISSIONS.menu.manage)
  create(@Body() body: BodyValues) {
    return this.prisma.menuCategory.create({ data: body as unknown as Prisma.MenuCategoryUncheckedCreateInput });
  }

  @Put(":id")
  @Permissions(PERMISSIONS.menu.manage)
  update(@Param("id") id: string, @Body() body: BodyValues) {
    return this.prisma.menuCategory.update({
      where: { id },
      data: body as unknown as Prisma.MenuCategoryUncheckedUpdateInput,
    });
  }

  @Delete(":id")
  @Permissions(PERMISSIONS.menu.manage)
  remove(@Param("id") id: string) {
    return this.prisma.menuCategory.update({ where: { id }, data: { deletedAt: new Date() } });
  }
}

@ApiTags("menu")
@ApiBearerAuth()
@Controller("menu-items")
export class MenuItemsController {
  constructor(@Inject(PrismaService) private readonly prisma: PrismaService) {}

  @Get()
  @ApiOperation({ summary: "Search the menu" })
  @Permissions(PERMISSIONS.menu.view)
  list(@Query("categoryId") categoryId?: string, @Query("search") search?: string) {
    return this.prisma.menuItem.findMany({
      where: {
        deletedAt: null,
        ...(categoryId ? { categoryId } : {}),
        ...(search ? { name: { contains: search } } : {}),
      },
      include: { category: true, variants: true, addonGroups: { include: { addonGroup: { include: { addons: true } } } } },
      orderBy: { name: "asc" },
    });
  }

  @Get("addon-groups")
  @Permissions(PERMISSIONS.menu.view)
  addonGroups() {
    return this.prisma.addonGroup.findMany({ include: { addons: true } });
  }

  @Post("addon-groups")
  @Permissions(PERMISSIONS.menu.manage)
  createAddonGroup(@Body() body: BodyValues) {
    return this.prisma.addonGroup.create({ data: body as unknown as Prisma.AddonGroupUncheckedCreateInput });
  }

  @Put("addon-groups/:gid")
  @ApiOperation({ summary: "Update an add-on group" })
  @Permissions(PERMISSIONS.menu.manage)
  updateAddonGroup(@Param("gid") gid: string, @Body() body: BodyValues) {
    return this.prisma.addonGroup.update({
      where: { id: gid },
      data: body as unknown as Prisma.AddonGroupUncheckedUpdateInput,
    });
  }

  @Delete("addon-groups/:gid")
  @ApiOperation({ summary: "Delete an add-on group" })
  @Permissions(PERMISSIONS.menu.manage)
  removeAddonGroup(@Param("gid") gid: string) {
    return this.prisma.addonGroup.delete({ where: { id: gid } });
  }

  @Post("addon-groups/:gid/addons")
  @Permissions(PERMISSIONS.menu.manage)
  createAddon(@Param("gid") gid: string, @Body() body: BodyValues) {
    return this.prisma.addon.create({
      data: { ...(body as unknown as Prisma.AddonUncheckedCreateInput), groupId: gid },
    });
  }

  @Put("addons/:aid")
  @ApiOperation({ summary: "Update an add-on" })
  @Permissions(PERMISSIONS.menu.manage)
  updateAddon(@Param("aid") aid: string, @Body() body: BodyValues) {
    return this.prisma.addon.update({
      where: { id: aid },
      data: body as unknown as Prisma.AddonUncheckedUpdateInput,
    });
  }

  @Delete("addons/:aid")
  @ApiOperation({ summary: "Delete an add-on" })
  @Permissions(PERMISSIONS.menu.manage)
  removeAddon(@Param("aid") aid: string) {
    return this.prisma.addon.delete({ where: { id: aid } });
  }

  @Get(":id")
  @Permissions(PERMISSIONS.menu.view)
  get(@Param("id") id: string) {
    return this.prisma.menuItem.findUnique({
      where: { id },
      include: {
        category: true,
        variants: true,
        addonGroups: { include: { addonGroup: { include: { addons: true } } } },
        recipes: { include: { items: { include: { ingredient: true } } } },
      },
    });
  }

  @Post()
  @Permissions(PERMISSIONS.menu.manage)
  create(@Body() body: BodyValues) {
    return this.prisma.menuItem.create({ data: body as unknown as Prisma.MenuItemUncheckedCreateInput });
  }

  @Put(":id")
  @Permissions(PERMISSIONS.menu.manage)
  update(@Param("id") id: string, @Body() body: BodyValues) {
    return this.prisma.menuItem.update({
      where: { id },
      data: body as unknown as Prisma.MenuItemUncheckedUpdateInput,
    });
  }

  @Delete(":id")
  @Permissions(PERMISSIONS.menu.manage)
  remove(@Param("id") id: string) {
    return this.prisma.menuItem.update({ where: { id }, data: { deletedAt: new Date() } });
  }

  @Post(":id/variants")
  @Permissions(PERMISSIONS.menu.manage)
  createVariant(@Param("id") id: string, @Body() body: BodyValues) {
    return this.prisma.menuVariant.create({
      data: { ...(body as unknown as Prisma.MenuVariantUncheckedCreateInput), menuItemId: id },
    });
  }

  @Put("variants/:vid")
  @ApiOperation({ summary: "Update a menu item variant" })
  @Permissions(PERMISSIONS.menu.manage)
  updateVariant(@Param("vid") vid: string, @Body() body: BodyValues) {
    return this.prisma.menuVariant.update({
      where: { id: vid },
      data: body as unknown as Prisma.MenuVariantUncheckedUpdateInput,
    });
  }

  @Delete("variants/:vid")
  @Permissions(PERMISSIONS.menu.manage)
  removeVariant(@Param("vid") vid: string) {
    return this.prisma.menuVariant.delete({ where: { id: vid } });
  }

  @Post(":id/addon-groups/:gid")
  @Permissions(PERMISSIONS.menu.manage)
  attachAddonGroup(@Param("id") id: string, @Param("gid") gid: string) {
    return this.prisma.menuItemAddonGroup.create({ data: { menuItemId: id, addonGroupId: gid } });
  }

  @Delete(":id/addon-groups/:gid")
  @ApiOperation({ summary: "Detach an add-on group from a menu item" })
  @Permissions(PERMISSIONS.menu.manage)
  detachAddonGroup(@Param("id") id: string, @Param("gid") gid: string) {
    return this.prisma.menuItemAddonGroup.delete({
      where: { menuItemId_addonGroupId: { menuItemId: id, addonGroupId: gid } },
    });
  }
}
