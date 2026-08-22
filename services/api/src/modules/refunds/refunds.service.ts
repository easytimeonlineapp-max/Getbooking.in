import { Inject, Injectable } from "@nestjs/common";
import { PaymentStatus, RefundStatus } from "@prisma/client";
import { PrismaService } from "../../common/prisma.module";
import {
  PAYMENT_PROVIDER,
  PaymentProvider,
} from "../payments/payment-provider";

@Injectable()
export class RefundsService {
  constructor(
    private readonly prisma: PrismaService,
    @Inject(PAYMENT_PROVIDER) private readonly provider: PaymentProvider,
  ) {}

  async request(
    paymentOrderId: string,
    amountPaise: bigint,
    reason: string,
    idempotencyKey: string,
  ): Promise<{ id: string }> {
    if (amountPaise <= 0n) throw new RangeError("INVALID_REFUND_AMOUNT");
    const refund = await this.prisma.$transaction(async (tx) => {
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtextextended(${paymentOrderId}, 0))`;
      const duplicate = await tx.refund.findUnique({
        where: { idempotencyKey },
      });
      if (duplicate) return duplicate;
      const order = await tx.paymentOrder.findUniqueOrThrow({
        where: { id: paymentOrderId },
      });
      if (order.status !== PaymentStatus.CAPTURED)
        throw new Error("PAYMENT_NOT_CAPTURED");
      const aggregate = await tx.refund.aggregate({
        where: {
          paymentOrderId,
          status: {
            in: [
              RefundStatus.REQUESTED,
              RefundStatus.PROCESSING,
              RefundStatus.SUCCEEDED,
            ],
          },
        },
        _sum: { amountPaise: true },
      });
      if ((aggregate._sum.amountPaise ?? 0n) + amountPaise > order.amountPaise)
        throw new Error("REFUND_EXCEEDS_CAPTURE");
      return tx.refund.create({
        data: { paymentOrderId, amountPaise, reason, idempotencyKey },
      });
    });
    return { id: refund.id };
  }
}

