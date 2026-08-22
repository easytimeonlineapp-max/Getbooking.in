import { Module } from "@nestjs/common";
import { PaymentsModule } from "../payments/payments.module";
import { RefundsService } from "./refunds.service";

@Module({
  imports: [PaymentsModule],
  providers: [RefundsService],
  exports: [RefundsService],
})
export class RefundsModule {}

