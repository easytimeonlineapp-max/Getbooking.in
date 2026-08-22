import { Inject, Injectable } from "@nestjs/common";
import { PaymentStatus } from "@prisma/client";
import { PrismaService } from "../../common/prisma.module";
import { PAYMENT_PROVIDER, PaymentProvider } from "./payment-provider";

@Injectable()
export class WebhookService {
  constructor(
    private readonly prisma: PrismaService,
    @Inject(PAYMENT_PROVIDER) private readonly provider: PaymentProvider,
  ) {}

  async ingest(
    rawBody: Buffer,
    headers: Readonly<Record<string, string | string[] | undefined>>,
  ): Promise<void> {
    const event = await this.provider.verifyWebhook(rawBody, headers);
    const order = await this.prisma.paymentOrder.findFirst({
      where: {
        provider: this.provider.name,
        providerOrderId: event.providerOrderId,
      },
    });
    const recorded = await this.prisma.webhookEvent.upsert({
      where: {
        provider_providerEventId: {
          provider: this.provider.name,
          providerEventId: event.eventId,
        },
      },
      create: {
        provider: this.provider.name,
        providerEventId: event.eventId,
        paymentOrderId: order?.id ?? null,
        eventType: event.eventType,
        payload: event.payload,
      },
      update: {},
    });
    if (recorded.processedAt) return;
    if (!order) throw new Error("UNKNOWN_PROVIDER_ORDER");
    if (event.eventType === "payment.captured") {
      if (!event.providerPaymentId || event.amountPaise === undefined)
        throw new Error("INVALID_CAPTURE_EVENT");
      await this.prisma.paymentTransaction.upsert({
        where: {
          providerPaymentId_kind: {
            providerPaymentId: event.providerPaymentId,
            kind: "CAPTURE",
          },
        },
        create: {
          paymentOrderId: order.id,
          providerPaymentId: event.providerPaymentId,
          kind: "CAPTURE",
          amountPaise: event.amountPaise,
          payload: event.payload,
          occurredAt: new Date(),
        },
        update: {},
      });
      await this.prisma.paymentOrder.update({
        where: { id: order.id },
        data: { status: PaymentStatus.CAPTURED },
      });
    }
    await this.prisma.webhookEvent.update({
      where: { id: recorded.id },
      data: { processedAt: new Date() },
    });
  }
}

