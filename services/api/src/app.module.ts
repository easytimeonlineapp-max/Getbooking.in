import { Module } from "@nestjs/common";
import { HealthController } from "./health.controller";
import { PrismaModule } from "./common/prisma.module";
import { AuthModule } from "./modules/auth/auth.module";
import { InventoryModule } from "./modules/inventory/inventory.module";
import { BookingsModule } from "./modules/bookings/bookings.module";
import { PaymentsModule } from "./modules/payments/payments.module";
import { RefundsModule } from "./modules/refunds/refunds.module";
import { SettlementsModule } from "./modules/settlements/settlements.module";

@Module({
  imports: [
    PrismaModule,
    AuthModule,
    InventoryModule,
    BookingsModule,
    PaymentsModule,
    RefundsModule,
    SettlementsModule,
  ],
  controllers: [HealthController],
})
export class AppModule {}

