import { BookingStatus } from "@prisma/client";

const legalTransitions: Readonly<
  Record<BookingStatus, readonly BookingStatus[]>
> = {
  PAYMENT_PENDING: [
    "CONFIRMED",
    "EXPIRED",
    "PAYMENT_FAILED",
    "CANCELLED_BY_CUSTOMER",
    "CANCELLED_BY_VENDOR",
    "CANCELLED_BY_ADMIN",
  ],
  CONFIRMED: [
    "COMPLETED",
    "NO_SHOW",
    "CANCELLED_BY_CUSTOMER",
    "CANCELLED_BY_VENDOR",
    "CANCELLED_BY_ADMIN",
  ],
  COMPLETED: ["REFUND_PENDING"],
  EXPIRED: [],
  PAYMENT_FAILED: [],
  CANCELLED_BY_CUSTOMER: ["REFUND_PENDING"],
  CANCELLED_BY_VENDOR: ["REFUND_PENDING"],
  CANCELLED_BY_ADMIN: ["REFUND_PENDING"],
  NO_SHOW: ["REFUND_PENDING"],
  REFUND_PENDING: ["REFUNDED"],
  REFUNDED: [],
};

export function assertBookingTransition(
  from: BookingStatus,
  to: BookingStatus,
): void {
  if (!legalTransitions[from].includes(to))
    throw new Error(`ILLEGAL_BOOKING_TRANSITION:${from}:${to}`);
}

export function consumesInventory(status: BookingStatus): boolean {
  return [
    "PAYMENT_PENDING",
    "CONFIRMED",
    "COMPLETED",
    "NO_SHOW",
    "REFUND_PENDING",
  ].includes(status);
}

