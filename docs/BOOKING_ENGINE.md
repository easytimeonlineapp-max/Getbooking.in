# Getbooking Booking Engine Rules

## Goal
Prevent double bookings and keep customer, vendor, payment, and admin views consistent.

## Source of truth
The backend and PostgreSQL transactional state are authoritative.

Redis may assist with temporary holds, locks, rate limiting, and caching, but correctness must not depend on Redis alone.

## Booking flow
1. Customer selects facility/date/time/duration.
2. Backend validates venue/facility state, schedule, pricing, blocks, bookings, and active holds.
3. Backend creates a temporary hold with expiration.
4. Checkout/payment order is created only for a valid hold.
5. Payment provider processes payment.
6. Backend verifies provider result/webhook server-side.
7. Booking transitions to CONFIRMED exactly once.
8. Inventory remains consumed until cancellation/release according to policy.
9. Failed/expired holds release inventory.

## Suggested booking states
- DRAFT
- HOLD
- PAYMENT_PENDING
- CONFIRMED
- COMPLETED
- EXPIRED
- PAYMENT_FAILED
- CANCELLED_BY_CUSTOMER
- CANCELLED_BY_VENDOR
- CANCELLED_BY_ADMIN
- NO_SHOW
- REFUND_PENDING
- REFUNDED

Define legal transitions explicitly. Do not permit arbitrary status updates.

## Overlap protection
Two confirmed bookings must never overlap for the same facility.

During architecture review, evaluate PostgreSQL range/exclusion constraints versus another equally strong transactional strategy. Prefer database-enforced integrity where practical.

Write concurrency tests where multiple users attempt the same slot simultaneously.

## Offline bookings
Vendor-created walk-in/phone/WhatsApp bookings use the same inventory rules as online customer bookings.

An offline booking must immediately affect public availability.

## Holds
Hold duration should be configurable (for example 5–10 minutes; exact value is a product decision).

Frontend countdown is only informational. Server expiration decides validity.

Hold creation and confirmation must be idempotent.

## Payment rule
Never confirm solely because the client says payment succeeded.

Use provider verification/webhooks and idempotency keys.

## Pricing snapshot
At hold/booking creation, persist an auditable pricing breakdown including:
- base amount
- time/date pricing adjustment
- discount
- coupon
- platform fee
- taxes
- total customer payable
- platform commission
- vendor payable

Historical bookings must not change when current pricing changes.

## Cancellation
Cancellation eligibility and refund value are calculated server-side from the policy snapshot/rules applicable to the booking.

Cancellation must create status/history and financial/refund records rather than deleting the booking.

## Time zones
Store timestamps consistently (normally UTC) and store/use the venue timezone for schedule interpretation and customer display.

## Acceptance test
The critical concurrency test is:
- User A and User B request the same facility/time nearly simultaneously.
- At most one can obtain/convert valid inventory to a confirmed booking.
- Payment retry/webhook replay cannot create duplicate confirmed bookings or duplicate financial entries.
