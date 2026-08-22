import type { Prisma } from "@prisma/client";

export interface HoldCommand {
  readonly facilityId: string;
  readonly sportId: string;
  readonly customerId: string;
  readonly startsAt: Date;
  readonly endsAt: Date;
  readonly idempotencyKey: string;
  readonly quoteSnapshot: Prisma.InputJsonValue;
}

export interface OfflineBookingCommand {
  readonly facilityId: string;
  readonly sportId: string;
  readonly customerId?: string;
  readonly startsAt: Date;
  readonly endsAt: Date;
  readonly publicCode: string;
  readonly channel:
    "VENDOR_PHONE" | "VENDOR_WALK_IN" | "VENDOR_WHATSAPP" | "ADMIN";
  readonly contactSnapshot: Prisma.InputJsonValue;
  readonly policySnapshot: Prisma.InputJsonValue;
  readonly priceSnapshot: {
    readonly basePaise: bigint;
    readonly discountPaise: bigint;
    readonly feePaise: bigint;
    readonly taxPaise: bigint;
    readonly totalPaise: bigint;
    readonly commissionPaise: bigint;
    readonly vendorPayablePaise: bigint;
    readonly lineItems: Prisma.InputJsonValue;
  };
}

export class SlotUnavailableError extends Error {
  constructor() {
    super("SLOT_UNAVAILABLE");
  }
}

