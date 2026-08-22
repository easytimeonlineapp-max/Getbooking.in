import { Injectable } from "@nestjs/common";
import { PrismaService } from "../../common/prisma.module";

@Injectable()
export class SettlementsService {
  constructor(private readonly prisma: PrismaService) {}

  async createDraft(
    vendorId: string,
    periodStart: Date,
    periodEnd: Date,
  ): Promise<{ id: string; amountPaise: bigint }> {
    return this.prisma.$transaction(async (tx) => {
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtextextended(${`${vendorId}:${periodEnd.toISOString()}`}, 0))`;
      const bookings = await tx.booking.findMany({
        where: {
          facility: { venue: { vendorId } },
          status: { in: ["COMPLETED", "NO_SHOW"] },
          startsAt: { gte: periodStart, lt: periodEnd },
          settlementLines: { none: {} },
        },
        include: { price: true },
      });
      const amountPaise = bookings.reduce(
        (sum, booking) => sum + (booking.price?.vendorPayablePaise ?? 0n),
        0n,
      );
      const settlement = await tx.settlement.create({
        data: {
          vendorId,
          periodStart,
          periodEnd,
          amountPaise,
          lines: {
            create: bookings.map((booking) => ({
              bookingId: booking.id,
              type: "VENDOR_PAYABLE",
              amountPaise: booking.price?.vendorPayablePaise ?? 0n,
            })),
          },
        },
      });
      return { id: settlement.id, amountPaise };
    });
  }
}

