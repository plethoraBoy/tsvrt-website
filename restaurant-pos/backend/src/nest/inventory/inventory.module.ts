import { Module } from "@nestjs/common";
import { InventoryController } from "./inventory.controller";
import { IngredientBatchesService } from "./batches.service";

@Module({ controllers: [InventoryController], providers: [IngredientBatchesService] })
export class InventoryModule {}
