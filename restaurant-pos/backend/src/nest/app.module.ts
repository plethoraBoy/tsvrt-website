import { Module } from "@nestjs/common";
import { ConfigModule } from "@nestjs/config";
import { APP_FILTER, APP_GUARD } from "@nestjs/core";
import { isProductionEnvironment } from "../config/runtime.js";
import configuration from "./config/configuration";
import { PrismaModule } from "./prisma/prisma.module";
import { CommonModule } from "./common/common.module";
import { AllExceptionsFilter } from "./common/filters/all-exceptions.filter";
import { JwtAuthGuard } from "./common/guards/jwt-auth.guard";
import { PermissionsGuard } from "./common/guards/permissions.guard";
import { AuditModule } from "./audit/audit.module";
import { AuthModule } from "./auth/auth.module";
import { UsersModule } from "./users/users.module";
import { RolesModule } from "./roles/roles.module";
import { BranchesModule } from "./branches/branches.module";
import { MenuModule } from "./menu/menu.module";
import { FloorsModule } from "./floors/floors.module";
import { OrdersModule } from "./orders/orders.module";
import { KitchenModule } from "./kitchen/kitchen.module";
import { PaymentsModule } from "./payments/payments.module";
import { InventoryModule } from "./inventory/inventory.module";
import { CustomersModule } from "./customers/customers.module";
import { ReportsModule } from "./reports/reports.module";
import { ReservationsModule } from "./reservations/reservations.module";
import { RecipesModule } from "./recipes/recipes.module";
import { SettingsModule } from "./settings/settings.module";
import { LoyaltyModule } from "./loyalty/loyalty.module";
import { WasteModule } from "./waste/waste.module";
import { PosDraftsModule } from "./pos-drafts/pos-drafts.module";
import { KitchenStationsModule } from "./kitchen-stations/kitchen-stations.module";
import { IntegrationsModule } from "../integrations/integrations.module";
import { AutomationModule } from "./automation/automation.module";
import { EnterpriseModule } from "./enterprise/enterprise.module";

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      ignoreEnvFile: isProductionEnvironment(),
      load: [configuration],
    }),
    PrismaModule,
    CommonModule,
    AuditModule,
    AuthModule,
    UsersModule,
    RolesModule,
    BranchesModule,
    MenuModule,
    FloorsModule,
    OrdersModule,
    KitchenModule,
    PaymentsModule,
    InventoryModule,
    CustomersModule,
    ReportsModule,
    ReservationsModule,
    RecipesModule,
    SettingsModule,
    LoyaltyModule,
    WasteModule,
    PosDraftsModule,
    KitchenStationsModule,
    IntegrationsModule,
    AutomationModule,
    EnterpriseModule,
  ],
  providers: [
    { provide: APP_FILTER, useClass: AllExceptionsFilter },
    { provide: APP_GUARD, useClass: JwtAuthGuard },
    { provide: APP_GUARD, useClass: PermissionsGuard },
  ],
})
export class AppModule {}
