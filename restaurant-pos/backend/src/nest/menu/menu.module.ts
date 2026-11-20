import { Module } from "@nestjs/common";
import { CategoriesController, MenuItemsController } from "./menu.controller";
import { MenuCsvController } from "./csv.controller";
import {
  BranchMenuPricesController,
  MenuCategoryImageController,
  MenuItemImageController,
  MenuSchedulesController,
} from "./menu-extensions.controller";

@Module({
  controllers: [
    CategoriesController,
    MenuItemsController,
    MenuSchedulesController,
    BranchMenuPricesController,
    MenuItemImageController,
    MenuCategoryImageController,
    MenuCsvController,
  ],
})
export class MenuModule {}
