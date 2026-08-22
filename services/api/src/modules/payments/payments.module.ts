import { Module } from "@nestjs/common";
import { PAYMENT_PROVIDER } from "./payment-provider";
import { RazorpayPaymentProvider } from "./razorpay.provider";
import { WebhookService } from "./webhook.service";

@Module({
  providers: [
    RazorpayPaymentProvider,
    { provide: PAYMENT_PROVIDER, useExisting: RazorpayPaymentProvider },
    WebhookService,
  ],
  exports: [PAYMENT_PROVIDER, WebhookService],
})
export class PaymentsModule {}

