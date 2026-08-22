import { Injectable } from "@nestjs/common";
import { BookingStatus, HoldStatus, Prisma } from "@prisma/client";
import { PrismaService } from "../../common/prisma.module";
import {
  HoldCommand,
  OfflineBookingCommand,
  SlotUnavailableError,
} from "./inventory.types";

const HOLD_MILLISECONDS = 7 * 60 * 1_000;
const consumingStatuses: readonly BookingStatus[] = [
  "PAYMENT_PENDING",
  "CONFIRMED",
  "COMPLETED",
  "NO_SHOW",
  "REFUND_PENDING",
];

@Injectable()
export class InventoryService {
  constructor(private readonly prisma: PrismaService) {}

  async createHold(
    command: HoldCommand,
  ): Promise<{ id: string; expiresAt: Date }> {
    this.assertInterval(command.startsAt, command.endsAt);
    return this.prisma.$transaction(async (tx) => {
      await this.lockFacility(tx, command.facilityId);
      const duplicate = await tx.inventoryHold.findUnique({
        where: {
          customerId_idempotencyKey: {
            customerId: command.customerId,
            idempotencyKey: command.idempotencyKey,
          },
        },
      });
      if (duplicate)
        return { id: duplicate.id, expiresAt: duplicate.expiresAt };
      await this.expireHolds(tx, command.facilityId);
      await this.assertBookable(
        tx,
        command.facilityId,
        command.sportId,
        command.startsAt,
        command.endsAt,
      );
      const activeCount = await tx.inventoryHold.count({
        where: {
          customerId: command.customerId,
          status: HoldStatus.ACTIVE,
          expiresAt: { gt: new Date() },
        },
      });
      if (activeCount >= 2) throw new Error("ACTIVE_HOLD_LIMIT");
      const expiresAt = new Date(Date.now() + HOLD_MILLISECONDS);
      const hold = await tx.inventoryHold.create({
        data: { ...command, expiresAt, status: HoldStatus.ACTIVE },
      });
      return { id: hold.id, expiresAt };
    });
  }

  async createOfflineBooking(
    command: OfflineBookingCommand,
  ): Promise<{ id: string }> {
    this.assertInterval(command.startsAt, command.endsAt);
    return this.prisma.$transaction(async (tx) => {
      await this.lockFacility(tx, command.facilityId);
      await this.expireHolds(tx, command.facilityId);
      await this.assertBookable(
        tx,
        command.facilityId,
        command.sportId,
        command.startsAt,
        command.endsAt,
      );
      const booking = await tx.booking.create({
        data: {
          publicCode: command.publicCode,
          facilityId: command.facilityId,
          sportId: command.sportId,
          customerId: command.customerId ?? null,
          startsAt: command.startsAt,
          endsAt: command.endsAt,
          channel: command.channel,
          status: BookingStatus.CONFIRMED,
          contactSnapshot: command.contactSnapshot,
          policySnapshot: command.policySnapshot,
          price: { create: { ...command.priceSnapshot, currency: "INR" } },
          history: {
            create: {
              toStatus: BookingStatus.CONFIRMED,
              reason: "OFFLINE_BOOKING_CREATED",
            },
          },
        },
      });
      return { id: booking.id };
    });
  }

  async convertPaidHold(
    holdId: string,
    publicCode: string,
    providerAmountPaise: bigint,
  ): Promise<{ bookingId: string }> {
    return this.prisma.$transaction(async (tx) => {
      const hold = await tx.inventoryHold.findUniqueOrThrow({
        where: { id: holdId },
      });
      await this.lockFacility(tx, hold.facilityId);
      const existing = await tx.booking.findUnique({ where: { holdId } });
      if (existing) return { bookingId: existing.id };
      if (hold.status !== HoldStatus.ACTIVE || hold.expiresAt <= new Date())
        throw new Error("HOLD_EXPIRED_REQUIRES_REFUND");
      const quote = hold.quoteSnapshot as {
        totalPaise?: string;
        contact?: Prisma.InputJsonValue;
        policy?: Prisma.InputJsonValue;
        price?: Record<string, string>;
      };
      if (BigInt(quote.totalPaise ?? "-1") !== providerAmountPaise)
        throw new Error("PAYMENT_AMOUNT_MISMATCH");
      const p = quote.price;
      if (!p) throw new Error("INVALID_QUOTE_SNAPSHOT");
      const booking = await tx.booking.create({
        data: {
          publicCode,
          holdId,
          facilityId: hold.facilityId,
          sportId: hold.sportId,
          customerId: hold.customerId,
          startsAt: hold.startsAt,
          endsAt: hold.endsAt,
          channel: "CUSTOMER_WEB",
          status: BookingStatus.CONFIRMED,
          contactSnapshot: quote.contact ?? {},
          policySnapshot: quote.policy ?? {},
          price: {
            create: {
              currency: "INR",
              basePaise: BigInt(p.basePaise ?? "0"),
              discountPaise: BigInt(p.discountPaise ?? "0"),
              feePaise: BigInt(p.feePaise ?? "0"),
              taxPaise: BigInt(p.taxPaise ?? "0"),
              totalPaise: providerAmountPaise,
              commissionPaise: BigInt(p.commissionPaise ?? "0"),
              vendorPayablePaise: BigInt(p.vendorPayablePaise ?? "0"),
              lineItems: quote,
            },
          },
          history: {
            create: {
              toStatus: BookingStatus.CONFIRMED,
              reason: "PAYMENT_VERIFIED",
            },
          },
        },
      });
      await tx.inventoryHold.update({
        where: { id: holdId },
        data: { status: HoldStatus.CONVERTED },
      });
      return { bookingId: booking.id };
    });
  }

  private async lockFacility(
    tx: Prisma.TransactionClient,
    facilityId: string,
  ): Promise<void> {
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtextextended(${facilityId}, 0))`;
  }

  private async expireHolds(
    tx: Prisma.TransactionClient,
    facilityId: string,
  ): Promise<void> {
    await tx.inventoryHold.updateMany({
      where: {
        facilityId,
        status: HoldStatus.ACTIVE,
        expiresAt: { lte: new Date() },
      },
      data: { status: HoldStatus.EXPIRED },
    });
  }

  private async assertBookable(
    tx: Prisma.TransactionClient,
    facilityId: string,
    sportId: string,
    startsAt: Date,
    endsAt: Date,
  ): Promise<void> {
    const facilitySport = await tx.facilitySport.findFirst({
      where: {
        facilityId,
        sportId,
        active: true,
        facility: {
          active: true,
          venue: { status: "APPROVED", publishedAt: { not: null } },
        },
      },
    });
    if (!facilitySport) throw new SlotUnavailableError();
    const [hold, booking, block] = await Promise.all([
      tx.inventoryHold.findFirst({
        where: {
          facilityId,
          status: HoldStatus.ACTIVE,
          expiresAt: { gt: new Date() },
          startsAt: { lt: endsAt },
          endsAt: { gt: startsAt },
        },
      }),
      tx.booking.findFirst({
        where: {
          facilityId,
          status: { in: [...consumingStatuses] },
          startsAt: { lt: endsAt },
          endsAt: { gt: startsAt },
        },
      }),
      tx.inventoryBlock.findFirst({
        where: {
          facilityId,
          releasedAt: null,
          startsAt: { lt: endsAt },
          endsAt: { gt: startsAt },
        },
      }),
    ]);
    if (hold || booking || block) throw new SlotUnavailableError();
  }

  private assertInterval(startsAt: Date, endsAt: Date): void {
    if (!(startsAt < endsAt)) throw new RangeError("INVALID_INTERVAL");
    if (
      startsAt.getUTCMinutes() % 30 !== 0 ||
      endsAt.getUTCMinutes() % 30 !== 0
    )
      throw new RangeError("INVALID_SLOT_INCREMENT");
  }
}

