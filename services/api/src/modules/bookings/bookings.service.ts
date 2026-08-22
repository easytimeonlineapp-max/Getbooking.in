import { Injectable } from "@nestjs/common";
import { BookingStatus } from "@prisma/client";
import { PrismaService } from "../../common/prisma.module";
import { assertBookingTransition } from "./booking-state-machine";

@Injectable()
export class BookingsService {
  constructor(private readonly prisma: PrismaService) {}

  async transition(
    bookingId: string,
    to: BookingStatus,
    actorUserId: string | null,
    reason: string,
  ): Promise<void> {
    await this.prisma.$transaction(async (tx) => {
      const current = await tx.booking.findUniqueOrThrow({
        where: { id: bookingId },
        select: { status: true },
      });
      assertBookingTransition(current.status, to);
      await tx.booking.update({
        where: { id: bookingId, status: current.status },
        data: { status: to },
      });
      await tx.bookingStatusHistory.create({
        data: {
          bookingId,
          fromStatus: current.status,
          toStatus: to,
          actorUserId,
          reason,
        },
      });
    });
  }
}

