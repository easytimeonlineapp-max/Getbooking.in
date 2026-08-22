import { BookingStatus } from "@prisma/client";
import { describe, expect, it } from "vitest";
import {
  assertBookingTransition,
  consumesInventory,
} from "../src/modules/bookings/booking-state-machine";

describe("booking state machine", () => {
  it("allows verified confirmation but rejects arbitrary regression", () => {
    expect(() =>
      assertBookingTransition(
        BookingStatus.PAYMENT_PENDING,
        BookingStatus.CONFIRMED,
      ),
    ).not.toThrow();
    expect(() =>
      assertBookingTransition(
        BookingStatus.CONFIRMED,
        BookingStatus.PAYMENT_PENDING,
      ),
    ).toThrow("ILLEGAL_BOOKING_TRANSITION");
  });

  it("keeps refund-pending inventory consumed and releases cancelled inventory", () => {
    expect(consumesInventory(BookingStatus.REFUND_PENDING)).toBe(true);
    expect(consumesInventory(BookingStatus.CANCELLED_BY_CUSTOMER)).toBe(false);
  });
});

