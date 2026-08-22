# Getbooking Phase 1 — Phase A–C Architecture Proposal

Status: **Proposed for review; no application implementation is included.**

This proposal covers the domain, data, backend, API, security, payment, and settlement foundations for Phase 1. PostgreSQL is the transactional source of truth. Redis may improve latency and coordination, but loss or delay of Redis must not permit conflicting inventory.

## 1. Domain model

### Identity and access

- **User**: a human identity with a verified phone and optional email/profile. A user may be a customer and may also hold vendor or platform roles.
- **RefreshSession**: a revocable, rotated login session storing only a hash of the refresh token.
- **OtpChallenge**: short-lived, hashed OTP challenge with attempt and resend limits; never stores plaintext OTP.
- **VendorOrganization**: the legal/operating entity that owns one or more venues.
- **VendorMembership**: a user’s role in one vendor organization; this is the resource-ownership boundary for vendor APIs.
- **VendorDocument / SettlementAccount**: private KYC and payout configuration. Sensitive provider tokens/account data are encrypted or tokenized, never returned through ordinary APIs.

### Catalog and inventory

- **Sport**: configurable platform catalog entry (Box Cricket, Football, etc.).
- **Venue**: the public place/business: name, address, map position, timezone, amenities, policies, publication and approval state. A venue is not bookable inventory by itself.
- **Facility**: the independently reservable physical inventory unit inside a venue, such as Court 1 or Turf A. Availability, schedules, blocks, holds, and bookings attach to a facility.
- **FacilitySport**: many-to-many mapping. One facility can support several sports without duplicating inventory. A cricket and football offering on the same turf still conflict because both reserve the same `facilityId`.
- **OperatingSchedule**: recurring local wall-clock opening intervals for a facility, keyed by weekday and effective dates.
- **AvailabilityOverride**: a dated local exception that opens, closes, or changes an interval.
- **InventoryBlock**: an explicit maintenance/private/admin block that consumes facility time.
- **PricingRule**: versioned, effective-dated rules evaluated for facility, sport, local date/time, duration, channel, and optional override.

### Booking lifecycle

- **InventoryHold**: a temporary claim on one facility interval, with authoritative server expiry and idempotency key. It contains the quoted booking input and immutable price/policy snapshots.
- **Booking**: the durable reservation for a facility interval and selected sport. `channel` distinguishes customer online, vendor phone/walk-in/WhatsApp, and admin bookings; all channels use the same inventory constraint.
- **BookingStatusHistory**: append-only record of every legal transition, actor, reason, and request correlation.
- **BookingPriceSnapshot**: immutable line-item JSON plus normalized integer-paise totals, commission, tax, discount, and vendor payable values.
- **CancellationPolicySnapshot**: immutable policy/rule inputs captured at booking/hold time.

### Money movement

- **PaymentOrder**: an attempt to collect a booking amount through a provider.
- **PaymentTransaction**: append-only authorization/capture/failure transaction, unique by provider reference.
- **WebhookEvent**: raw, authenticated provider event envelope, uniquely recorded before processing.
- **Refund**: a separately tracked, idempotent refund request and provider result; multiple partial refunds may not exceed captured money.
- **LedgerEntry**: immutable double-entry-style financial posting for customer payment, tax, fee, commission, vendor payable, refund, adjustment, and settlement.
- **Settlement**: a vendor payout batch for a period.
- **SettlementLine**: links an eligible booking/refund/adjustment balance to exactly one settlement calculation. Paid bookings are not edited when a settlement changes.

### State machines

Inventory hold: `ACTIVE -> CONVERTED | EXPIRED | RELEASED`.

Booking: `PAYMENT_PENDING -> CONFIRMED -> COMPLETED | NO_SHOW`; cancellation may move an eligible booking to `CANCELLED_*`, then the financial workflow uses `REFUND_PENDING -> REFUNDED` where required. Offline bookings may be created directly as `CONFIRMED` in the same transaction that claims inventory. Status transitions are commands, not generic field updates.

Payment: `CREATED -> PENDING -> AUTHORIZED -> CAPTURED`, with terminal `FAILED | CANCELLED`; refunds have their own state machine. Out-of-order provider events are recorded but cannot regress a terminal/advanced state.

## 2. ER diagram

```mermaid
erDiagram
  USER ||--o{ REFRESH_SESSION : has
  USER ||--o{ VENDOR_MEMBERSHIP : holds
  VENDOR_ORGANIZATION ||--o{ VENDOR_MEMBERSHIP : grants
  VENDOR_ORGANIZATION ||--o{ VENUE : operates
  VENUE ||--o{ FACILITY : contains
  FACILITY ||--o{ FACILITY_SPORT : supports
  SPORT ||--o{ FACILITY_SPORT : offered_by
  FACILITY ||--o{ OPERATING_SCHEDULE : follows
  FACILITY ||--o{ AVAILABILITY_OVERRIDE : has
  FACILITY ||--o{ INVENTORY_BLOCK : consumes
  FACILITY ||--o{ PRICING_RULE : prices
  SPORT ||--o{ PRICING_RULE : may_scope
  FACILITY ||--o{ INVENTORY_HOLD : holds
  USER ||--o{ INVENTORY_HOLD : requests
  INVENTORY_HOLD o|--o| BOOKING : converts_to
  FACILITY ||--o{ BOOKING : reserves
  SPORT ||--o{ BOOKING : selected_for
  USER o|--o{ BOOKING : customer
  BOOKING ||--|| BOOKING_PRICE_SNAPSHOT : freezes
  BOOKING ||--o{ BOOKING_STATUS_HISTORY : records
  BOOKING ||--o{ PAYMENT_ORDER : collects
  PAYMENT_ORDER ||--o{ PAYMENT_TRANSACTION : produces
  PAYMENT_ORDER ||--o{ REFUND : refunds
  PAYMENT_ORDER ||--o{ WEBHOOK_EVENT : receives
  BOOKING ||--o{ LEDGER_ENTRY : posts
  VENDOR_ORGANIZATION ||--o{ SETTLEMENT : receives
  SETTLEMENT ||--o{ SETTLEMENT_LINE : contains
  BOOKING ||--o{ SETTLEMENT_LINE : contributes
```

## 3. PostgreSQL + Prisma schema proposal

The following is the core proposal, not a generated application schema. Peripheral entities (media, amenities, reviews, favourites, notifications, coupons, support, and audit payload details) can extend it without changing the inventory invariant.

```prisma
generator client { provider = "prisma-client-js" }
datasource db { provider = "postgresql"; url = env("DATABASE_URL") }

enum PlatformRole { CUSTOMER ADMIN SUPER_ADMIN SUPPORT_AGENT }
enum VendorRole { OWNER MANAGER RECEPTIONIST ACCOUNTANT }
enum ApprovalStatus { DRAFT PENDING APPROVED REJECTED SUSPENDED }
enum HoldStatus { ACTIVE CONVERTED EXPIRED RELEASED }
enum BookingChannel { CUSTOMER_WEB CUSTOMER_APP VENDOR_PHONE VENDOR_WALK_IN VENDOR_WHATSAPP ADMIN }
enum BookingStatus { PAYMENT_PENDING CONFIRMED COMPLETED EXPIRED PAYMENT_FAILED CANCELLED_BY_CUSTOMER CANCELLED_BY_VENDOR CANCELLED_BY_ADMIN NO_SHOW REFUND_PENDING REFUNDED }
enum PaymentStatus { CREATED PENDING AUTHORIZED CAPTURED FAILED CANCELLED }
enum RefundStatus { REQUESTED PROCESSING SUCCEEDED FAILED CANCELLED }
enum SettlementStatus { DRAFT APPROVED PROCESSING PAID FAILED CANCELLED }
enum OverrideKind { OPEN CLOSED PRICE_OVERRIDE }

model User {
  id String @id @default(uuid()) @db.Uuid
  phoneE164 String @unique @map("phone_e164")
  email String? @unique
  platformRoles PlatformRole[] @default([CUSTOMER]) @map("platform_roles")
  isActive Boolean @default(true) @map("is_active")
  createdAt DateTime @default(now()) @map("created_at") @db.Timestamptz(6)
  updatedAt DateTime @updatedAt @map("updated_at") @db.Timestamptz(6)
  memberships VendorMembership[]
  bookings Booking[]
  holds InventoryHold[]
  @@map("users")
}

model VendorOrganization {
  id String @id @default(uuid()) @db.Uuid
  legalName String @map("legal_name")
  status ApprovalStatus @default(DRAFT)
  createdAt DateTime @default(now()) @map("created_at") @db.Timestamptz(6)
  memberships VendorMembership[]
  venues Venue[]
  settlements Settlement[]
  @@map("vendor_organizations")
}

model VendorMembership {
  vendorId String @map("vendor_id") @db.Uuid
  userId String @map("user_id") @db.Uuid
  role VendorRole
  active Boolean @default(true)
  vendor VendorOrganization @relation(fields: [vendorId], references: [id], onDelete: Restrict)
  user User @relation(fields: [userId], references: [id], onDelete: Restrict)
  @@id([vendorId, userId])
  @@index([userId, active])
  @@map("vendor_memberships")
}

model Sport {
  id String @id @default(uuid()) @db.Uuid
  code String @unique
  name String
  active Boolean @default(true)
  facilities FacilitySport[]
  bookings Booking[]
  pricingRules PricingRule[]
  @@map("sports")
}

model Venue {
  id String @id @default(uuid()) @db.Uuid
  vendorId String @map("vendor_id") @db.Uuid
  name String
  slug String @unique
  timezone String // validated IANA zone, e.g. Asia/Kolkata
  latitude Decimal @db.Decimal(9, 6)
  longitude Decimal @db.Decimal(9, 6)
  status ApprovalStatus @default(DRAFT)
  publishedAt DateTime? @map("published_at") @db.Timestamptz(6)
  vendor VendorOrganization @relation(fields: [vendorId], references: [id], onDelete: Restrict)
  facilities Facility[]
  @@index([vendorId, status])
  @@map("venues")
}

model Facility {
  id String @id @default(uuid()) @db.Uuid
  venueId String @map("venue_id") @db.Uuid
  name String
  active Boolean @default(true)
  minimumDurationMinutes Int @map("minimum_duration_minutes")
  bookingIncrementMinutes Int @map("booking_increment_minutes")
  venue Venue @relation(fields: [venueId], references: [id], onDelete: Restrict)
  sports FacilitySport[]
  schedules OperatingSchedule[]
  overrides AvailabilityOverride[]
  blocks InventoryBlock[]
  pricingRules PricingRule[]
  holds InventoryHold[]
  bookings Booking[]
  @@unique([venueId, name])
  @@index([venueId, active])
  @@map("facilities")
}

model FacilitySport {
  facilityId String @map("facility_id") @db.Uuid
  sportId String @map("sport_id") @db.Uuid
  active Boolean @default(true)
  facility Facility @relation(fields: [facilityId], references: [id], onDelete: Cascade)
  sport Sport @relation(fields: [sportId], references: [id], onDelete: Restrict)
  @@id([facilityId, sportId])
  @@index([sportId, active, facilityId])
  @@map("facility_sports")
}

model OperatingSchedule {
  id String @id @default(uuid()) @db.Uuid
  facilityId String @map("facility_id") @db.Uuid
  weekday Int
  localStart DateTime @map("local_start") @db.Time(0)
  localEnd DateTime @map("local_end") @db.Time(0)
  effectiveFrom DateTime @map("effective_from") @db.Date
  effectiveTo DateTime? @map("effective_to") @db.Date
  facility Facility @relation(fields: [facilityId], references: [id], onDelete: Restrict)
  @@index([facilityId, weekday, effectiveFrom, effectiveTo])
  @@map("operating_schedules")
}

model AvailabilityOverride {
  id String @id @default(uuid()) @db.Uuid
  facilityId String @map("facility_id") @db.Uuid
  startsAt DateTime @map("starts_at") @db.Timestamptz(6)
  endsAt DateTime @map("ends_at") @db.Timestamptz(6)
  kind OverrideKind
  reason String?
  facility Facility @relation(fields: [facilityId], references: [id], onDelete: Restrict)
  @@index([facilityId, startsAt, endsAt])
  @@map("availability_overrides")
}

model PricingRule {
  id String @id @default(uuid()) @db.Uuid
  facilityId String @map("facility_id") @db.Uuid
  sportId String? @map("sport_id") @db.Uuid
  priority Int
  startsAt DateTime @map("starts_at") @db.Timestamptz(6)
  endsAt DateTime? @map("ends_at") @db.Timestamptz(6)
  amountPaise BigInt @map("amount_paise")
  rule Json
  facility Facility @relation(fields: [facilityId], references: [id], onDelete: Restrict)
  sport Sport? @relation(fields: [sportId], references: [id], onDelete: Restrict)
  @@index([facilityId, sportId, startsAt, endsAt, priority])
  @@map("pricing_rules")
}

model InventoryHold {
  id String @id @default(uuid()) @db.Uuid
  facilityId String @map("facility_id") @db.Uuid
  sportId String @map("sport_id") @db.Uuid
  customerId String @map("customer_id") @db.Uuid
  startsAt DateTime @map("starts_at") @db.Timestamptz(6)
  endsAt DateTime @map("ends_at") @db.Timestamptz(6)
  expiresAt DateTime @map("expires_at") @db.Timestamptz(6)
  status HoldStatus @default(ACTIVE)
  idempotencyKey String @map("idempotency_key")
  quoteSnapshot Json @map("quote_snapshot")
  createdAt DateTime @default(now()) @map("created_at") @db.Timestamptz(6)
  facility Facility @relation(fields: [facilityId], references: [id], onDelete: Restrict)
  customer User @relation(fields: [customerId], references: [id], onDelete: Restrict)
  booking Booking?
  @@unique([customerId, idempotencyKey])
  @@index([facilityId, startsAt, endsAt, status, expiresAt])
  @@index([expiresAt, status])
  @@map("inventory_holds")
}

model InventoryBlock {
  id String @id @default(uuid()) @db.Uuid
  facilityId String @map("facility_id") @db.Uuid
  startsAt DateTime @map("starts_at") @db.Timestamptz(6)
  endsAt DateTime @map("ends_at") @db.Timestamptz(6)
  reason String
  releasedAt DateTime? @map("released_at") @db.Timestamptz(6)
  facility Facility @relation(fields: [facilityId], references: [id], onDelete: Restrict)
  @@index([facilityId, startsAt, endsAt])
  @@map("inventory_blocks")
}

model Booking {
  id String @id @default(uuid()) @db.Uuid
  publicCode String @unique @map("public_code")
  holdId String? @unique @map("hold_id") @db.Uuid
  facilityId String @map("facility_id") @db.Uuid
  sportId String @map("sport_id") @db.Uuid
  customerId String? @map("customer_id") @db.Uuid
  startsAt DateTime @map("starts_at") @db.Timestamptz(6)
  endsAt DateTime @map("ends_at") @db.Timestamptz(6)
  channel BookingChannel
  status BookingStatus
  contactSnapshot Json @map("contact_snapshot")
  policySnapshot Json @map("policy_snapshot")
  createdAt DateTime @default(now()) @map("created_at") @db.Timestamptz(6)
  hold InventoryHold? @relation(fields: [holdId], references: [id], onDelete: Restrict)
  facility Facility @relation(fields: [facilityId], references: [id], onDelete: Restrict)
  sport Sport @relation(fields: [sportId], references: [id], onDelete: Restrict)
  customer User? @relation(fields: [customerId], references: [id], onDelete: Restrict)
  price BookingPriceSnapshot?
  history BookingStatusHistory[]
  paymentOrders PaymentOrder[]
  ledgerEntries LedgerEntry[]
  settlementLines SettlementLine[]
  @@index([facilityId, startsAt, endsAt, status])
  @@index([customerId, createdAt])
  @@map("bookings")
}

model BookingPriceSnapshot {
  bookingId String @id @map("booking_id") @db.Uuid
  currency String @default("INR")
  basePaise BigInt @map("base_paise")
  discountPaise BigInt @map("discount_paise")
  feePaise BigInt @map("fee_paise")
  taxPaise BigInt @map("tax_paise")
  totalPaise BigInt @map("total_paise")
  commissionPaise BigInt @map("commission_paise")
  vendorPayablePaise BigInt @map("vendor_payable_paise")
  lineItems Json @map("line_items")
  booking Booking @relation(fields: [bookingId], references: [id], onDelete: Restrict)
  @@map("booking_price_snapshots")
}

model BookingStatusHistory {
  id BigInt @id @default(autoincrement())
  bookingId String @map("booking_id") @db.Uuid
  fromStatus BookingStatus? @map("from_status")
  toStatus BookingStatus @map("to_status")
  actorUserId String? @map("actor_user_id") @db.Uuid
  reason String?
  metadata Json?
  createdAt DateTime @default(now()) @map("created_at") @db.Timestamptz(6)
  booking Booking @relation(fields: [bookingId], references: [id], onDelete: Restrict)
  @@index([bookingId, createdAt])
  @@map("booking_status_history")
}

model PaymentOrder {
  id String @id @default(uuid()) @db.Uuid
  bookingId String @map("booking_id") @db.Uuid
  provider String
  providerOrderId String? @map("provider_order_id")
  idempotencyKey String @unique @map("idempotency_key")
  amountPaise BigInt @map("amount_paise")
  currency String @default("INR")
  status PaymentStatus @default(CREATED)
  booking Booking @relation(fields: [bookingId], references: [id], onDelete: Restrict)
  transactions PaymentTransaction[]
  refunds Refund[]
  webhooks WebhookEvent[]
  @@unique([provider, providerOrderId])
  @@index([bookingId, status])
  @@map("payment_orders")
}

model PaymentTransaction {
  id String @id @default(uuid()) @db.Uuid
  paymentOrderId String @map("payment_order_id") @db.Uuid
  providerPaymentId String @map("provider_payment_id")
  kind String
  amountPaise BigInt @map("amount_paise")
  payload Json
  occurredAt DateTime @map("occurred_at") @db.Timestamptz(6)
  paymentOrder PaymentOrder @relation(fields: [paymentOrderId], references: [id], onDelete: Restrict)
  @@unique([providerPaymentId, kind])
  @@index([paymentOrderId, occurredAt])
  @@map("payment_transactions")
}

model WebhookEvent {
  id String @id @default(uuid()) @db.Uuid
  provider String
  providerEventId String @map("provider_event_id")
  paymentOrderId String? @map("payment_order_id") @db.Uuid
  eventType String @map("event_type")
  payload Json
  receivedAt DateTime @default(now()) @map("received_at") @db.Timestamptz(6)
  processedAt DateTime? @map("processed_at") @db.Timestamptz(6)
  processingError String? @map("processing_error")
  paymentOrder PaymentOrder? @relation(fields: [paymentOrderId], references: [id], onDelete: Restrict)
  @@unique([provider, providerEventId])
  @@index([processedAt, receivedAt])
  @@map("webhook_events")
}

model Refund {
  id String @id @default(uuid()) @db.Uuid
  paymentOrderId String @map("payment_order_id") @db.Uuid
  idempotencyKey String @unique @map("idempotency_key")
  providerRefundId String? @map("provider_refund_id")
  amountPaise BigInt @map("amount_paise")
  status RefundStatus @default(REQUESTED)
  reason String
  paymentOrder PaymentOrder @relation(fields: [paymentOrderId], references: [id], onDelete: Restrict)
  @@unique([paymentOrderId, providerRefundId])
  @@index([paymentOrderId, status])
  @@map("refunds")
}

model LedgerEntry {
  id BigInt @id @default(autoincrement())
  bookingId String? @map("booking_id") @db.Uuid
  accountCode String @map("account_code")
  direction String
  amountPaise BigInt @map("amount_paise")
  currency String @default("INR")
  referenceType String @map("reference_type")
  referenceId String @map("reference_id")
  createdAt DateTime @default(now()) @map("created_at") @db.Timestamptz(6)
  booking Booking? @relation(fields: [bookingId], references: [id], onDelete: Restrict)
  @@unique([referenceType, referenceId, accountCode, direction])
  @@index([bookingId, createdAt])
  @@map("ledger_entries")
}

model Settlement {
  id String @id @default(uuid()) @db.Uuid
  vendorId String @map("vendor_id") @db.Uuid
  periodStart DateTime @map("period_start") @db.Timestamptz(6)
  periodEnd DateTime @map("period_end") @db.Timestamptz(6)
  amountPaise BigInt @map("amount_paise")
  status SettlementStatus @default(DRAFT)
  providerTransferId String? @unique @map("provider_transfer_id")
  vendor VendorOrganization @relation(fields: [vendorId], references: [id], onDelete: Restrict)
  lines SettlementLine[]
  @@index([vendorId, status, periodEnd])
  @@map("settlements")
}

model SettlementLine {
  id String @id @default(uuid()) @db.Uuid
  settlementId String @map("settlement_id") @db.Uuid
  bookingId String @map("booking_id") @db.Uuid
  type String
  amountPaise BigInt @map("amount_paise")
  settlement Settlement @relation(fields: [settlementId], references: [id], onDelete: Restrict)
  booking Booking @relation(fields: [bookingId], references: [id], onDelete: Restrict)
  @@unique([bookingId, type])
  @@index([settlementId])
  @@map("settlement_lines")
}
```

## 4. Indexes and integrity constraints

Prisma cannot declare PostgreSQL exclusion constraints, partial indexes, or all check constraints. Add them in reviewed SQL migrations:

```sql
CREATE EXTENSION IF NOT EXISTS btree_gist;

ALTER TABLE venues ADD CONSTRAINT venues_timezone_nonempty CHECK (timezone <> '');
ALTER TABLE facilities ADD CONSTRAINT facility_durations_positive
  CHECK (minimum_duration_minutes > 0 AND booking_increment_minutes > 0);
ALTER TABLE operating_schedules ADD CONSTRAINT schedule_weekday_valid CHECK (weekday BETWEEN 0 AND 6);
ALTER TABLE inventory_holds ADD CONSTRAINT hold_interval_valid CHECK (starts_at < ends_at AND expires_at > created_at);
ALTER TABLE inventory_blocks ADD CONSTRAINT block_interval_valid CHECK (starts_at < ends_at);
ALTER TABLE bookings ADD CONSTRAINT booking_interval_valid CHECK (starts_at < ends_at);
ALTER TABLE pricing_rules ADD CONSTRAINT pricing_nonnegative CHECK (amount_paise >= 0);
ALTER TABLE booking_price_snapshots ADD CONSTRAINT price_snapshot_nonnegative
  CHECK (base_paise >= 0 AND discount_paise >= 0 AND fee_paise >= 0 AND tax_paise >= 0
    AND total_paise >= 0 AND commission_paise >= 0 AND vendor_payable_paise >= 0);
ALTER TABLE refunds ADD CONSTRAINT refund_positive CHECK (amount_paise > 0);

ALTER TABLE bookings ADD CONSTRAINT bookings_no_inventory_overlap
  EXCLUDE USING gist (
    facility_id WITH =,
    tstzrange(starts_at, ends_at, '[)') WITH &&
  ) WHERE (status IN ('PAYMENT_PENDING','CONFIRMED','COMPLETED','NO_SHOW','REFUND_PENDING'));

ALTER TABLE inventory_blocks ADD CONSTRAINT blocks_no_overlap_each_other
  EXCLUDE USING gist (
    facility_id WITH =,
    tstzrange(starts_at, ends_at, '[)') WITH &&
  ) WHERE (released_at IS NULL);

CREATE INDEX holds_active_interval_gist ON inventory_holds
  USING gist (facility_id, tstzrange(starts_at, ends_at, '[)'))
  WHERE status = 'ACTIVE';
CREATE INDEX bookings_customer_recent ON bookings (customer_id, created_at DESC) WHERE customer_id IS NOT NULL;
CREATE INDEX webhooks_unprocessed ON webhook_events (received_at) WHERE processed_at IS NULL;
```

Because `now()` is volatile with respect to partial-index membership, an exclusion constraint cannot safely express “ACTIVE and not expired” holds. Hold conflicts are enforced by the transaction strategy below, while a cleanup worker changes expired hold status. Cross-table conflicts among holds, bookings, and blocks also require a serialization point; separate exclusion constraints alone are insufficient.

Additional integrity rules implemented transactionally and tested:

- selected `sportId` must be an active `FacilitySport` for the booked facility;
- venue/facility must be approved, published, active, open, and within schedules/overrides;
- all money is `BIGINT` paise with `currency = INR` in Phase 1; API values serialize as decimal strings or safe validated integers, never JavaScript floating point;
- refunds sum to no more than captured amount, under a locked payment-order row;
- settlement lines use eligible, posted ledger balances and cannot be paid twice;
- financial, snapshot, webhook, history, and audit records are append-only through application permissions and database grants/triggers where appropriate;
- destructive cascade is restricted for transactional/financial records; catalog join cleanup may cascade.

## 5. Booking overlap and concurrency strategy

Use a **database-first per-facility serialization strategy**:

1. Begin a short PostgreSQL transaction at `READ COMMITTED`.
2. Acquire `pg_advisory_xact_lock(hash(facility_id))` (or lock a dedicated `facility_inventory` row `FOR UPDATE`). All commands that create/release holds, bookings, or blocks for a facility take the same lock.
3. Resolve venue-local input to exact UTC `[startsAt, endsAt)` once; reject DST gaps/ambiguity rather than guessing.
4. Mark matching expired holds `EXPIRED` inside the transaction.
5. Validate publication, sport mapping, operating schedule, overrides, duration/increment, price, blocks, active holds, and consuming booking states.
6. Insert the hold/offline booking/block. The booking exclusion constraint remains a final invariant and maps PostgreSQL conflict `23P01` to HTTP `409 SLOT_UNAVAILABLE`.
7. Commit, then publish cache invalidation/events via a transactional outbox.

The same lock is taken when converting a hold after verified payment. Conversion checks `status=ACTIVE`, `expiresAt > database clock`, interval and quote identity, payment amount/currency, and absence of conflicts. The hold becomes `CONVERTED` and the booking becomes `CONFIRMED` exactly once in one transaction.

Payment arriving just after hold expiry is an expected edge case: never steal inventory. Re-check availability under the lock; confirm only if still free and policy permits, otherwise record the captured payment and automatically initiate a full refund/manual exception workflow.

Redis may keep countdown keys and reduce contention, but PostgreSQL decides. Cache invalidation is not awaited for correctness. Concurrency tests must run against real PostgreSQL, use barriers to race at least 20 callers, and prove one winner, no overlaps, idempotent retries, webhook replays, offline-vs-online conflict, block-vs-hold conflict, and expiry/payment races.

## 6. NestJS module boundaries

- **AuthModule**: OTP, sessions, token rotation/revocation, MFA hooks.
- **UsersModule**: customer profile and account lifecycle.
- **VendorsModule**: organizations, memberships, KYC/bank metadata, ownership policies.
- **CatalogModule**: sports, amenities, cities/localities.
- **VenuesModule**: venue identity, moderation/publication, media metadata.
- **FacilitiesModule**: facilities and facility-sport mappings.
- **SchedulesModule**: operating schedules and exceptions.
- **PricingModule**: rule evaluation and immutable quote construction.
- **AvailabilityModule**: read models/search availability; never confirms inventory.
- **InventoryModule**: shared transaction/lock service for holds, blocks, and claims.
- **HoldsModule**: hold commands and expiration worker.
- **BookingsModule**: booking state machine, online/offline commands, history, cancellation.
- **PaymentsModule**: payment orchestration and provider ports/webhooks.
- **RefundsModule**: refund eligibility, provider calls, reconciliation.
- **LedgerModule**: immutable postings and balances.
- **SettlementsModule**: eligibility, batching, approval, payout, reconciliation.
- **Reviews/Favourites/Notifications/SupportModule**: Phase 1 supporting domains.
- **AdminModule**: orchestration endpoints only; domain rules stay in owning modules.
- **AuditModule** and **OutboxModule**: cross-cutting append-only audit and reliable event delivery.

Modules expose application commands/queries and ports, not Prisma repositories across boundaries. Controllers do validation/authentication and delegate. Dependency direction is domain/application -> ports; infrastructure implements Prisma, Redis, object storage, SMS, payments, and payout adapters.

## 7. REST API architecture

Base path `/api/v1`; JSON; OpenAPI generated and checked in CI. Use cursor pagination, request IDs, standard error envelopes, and `Idempotency-Key` on retried commands. Dates are ISO 8601 with offsets at the boundary; booking commands accept venue-local date/time plus venue timezone context and return resolved UTC instants and local display fields.

Representative resources:

- Public: `GET /sports`, `GET /venues/search`, `GET /venues/:slug`, `GET /facilities/:id/availability`, `POST /auth/otp/challenges`, `POST /auth/otp/verify`.
- Customer: `POST /holds`, `GET /holds/:id`, `DELETE /holds/:id`, `POST /bookings/:id/payment-orders`, `GET /bookings`, `GET /bookings/:id`, `POST /bookings/:id/cancellations`, `GET /refunds/:id`.
- Vendor scoped: `GET/POST /vendor/venues`, facility/sport/schedule/pricing subresources, `GET /vendor/calendar`, `POST /vendor/bookings` (offline), `POST /vendor/blocks`, `DELETE /vendor/blocks/:id`, settlement read endpoints.
- Provider ingress: `POST /webhooks/payments/:provider` uses raw request bytes, provider signature verification, event dedupe, and rapid acknowledgement after durable recording.
- Admin: approval/moderation commands, booking/refund/settlement exception commands, audit queries. Sensitive commands require reason, stronger permission, and step-up authentication where configured.

Do not expose generic status mutation endpoints. Use intention-revealing commands such as `/confirm`, `/cancel`, `/approve`, `/refund`, with optimistic version or idempotency protection. A `409` is used for inventory conflicts; `422` for invalid state transitions; `403` does not reveal cross-tenant resources.

## 8. Authentication and RBAC design

- Customer phone OTP: normalize E.164, generic responses to prevent enumeration, salted hash, 5-minute expiry, max attempts, per-phone/device/IP rate limits, resend cooldown, and abuse monitoring.
- Access JWT: 5–15 minutes, asymmetric signing, audience/issuer/key ID, no sensitive data. Refresh token: opaque, single-use rotation, hashed at rest, reuse detection revokes the token family. Secure HttpOnly/SameSite cookies for web; OS secure storage for mobile.
- Vendor/admin identities use stronger assurance; support TOTP/WebAuthn MFA and step-up for bank, refund, settlement, KYC, role, and destructive changes.
- RBAC roles match `CUSTOMER`, vendor `OWNER/MANAGER/RECEPTIONIST/ACCOUNTANT`, and platform `ADMIN/SUPER_ADMIN/SUPPORT_AGENT`. Permissions are explicit capabilities. Every vendor query is additionally scoped by active membership `vendorId`; venue/facility IDs never bypass ownership checks.
- Support impersonation, if later approved, requires explicit justification, visible banner, short expiry, and complete audit; it must not reveal raw secrets or authorize payouts.
- CSRF protection is required for cookie-authenticated mutations; strict CORS and origin validation apply. Logouts and security events revoke sessions.

## 9. Payment provider abstraction

```ts
interface PaymentProvider {
  createOrder(input: CreatePaymentOrder, idempotencyKey: string): Promise<ProviderOrder>;
  verifyClientReturn(input: SignedClientReturn): Promise<VerifiedPaymentReference>;
  verifyWebhook(rawBody: Buffer, headers: Headers): Promise<VerifiedWebhookEvent>;
  fetchPayment(providerPaymentId: string): Promise<ProviderPayment>;
  createRefund(input: CreateRefund, idempotencyKey: string): Promise<ProviderRefund>;
  fetchRefund(providerRefundId: string): Promise<ProviderRefund>;
}
```

Provider adapters map provider states into canonical states but retain raw signed evidence. Webhook processing is: verify signature using raw bytes -> insert `(provider, providerEventId)` -> acknowledge duplicate -> resolve internal order using server-owned metadata -> lock order/booking -> apply monotonic state transition and ledger postings -> mark event processed. A client return can trigger server verification but never confirms by itself. A reconciliation worker polls stuck orders/refunds and compares provider totals.

Secrets live in a secret manager, rotate without schema changes, and never appear in logs. Provider order amount/currency/internal booking reference must exactly match the immutable snapshot. Refund creation locks the order, checks refundable balance and policy, persists the request before calling the provider, then reconciles uncertain timeouts using the same idempotency key.

## 10. Vendor settlement architecture

Use an internal immutable ledger, not ad-hoc sums of mutable booking rows.

1. Captured payment posts customer cash/processor receivable, tax/fee, commission, and vendor payable entries from the price snapshot.
2. Refunds and approved adjustments post reversing entries; nothing rewrites the original booking economics.
3. A settlement eligibility job selects vendor payable balances after the configurable event (completion or cancellation/refund window) and any reserve/holdback.
4. Under a vendor-period lock, create a `DRAFT` settlement and immutable lines. Approval is separate from calculation; maker-checker is recommended for manual/admin payouts.
5. Payout adapter sends an idempotent transfer using settlement ID. Webhook/poll reconciliation changes `PROCESSING -> PAID|FAILED` and records provider reference.
6. Late refunds after payout create a negative balance carried to a later settlement or a controlled recovery process; never mutate a paid settlement.

Settlement reports expose opening balance, bookings, commission/tax/fees, refunds/adjustments, payout, and closing balance. Bank-account changes are versioned, step-up authenticated, audited, and subject to a cooling period. Decide whether the platform or vendor is merchant of record before finalizing GST/TDS postings and invoices.

## 11. Security risks and edge cases

- **Double booking**: cross-channel races, multi-sport facility races, stale caches, blocks racing holds; mitigated by the shared facility lock and DB constraints.
- **Payment replay/out of order**: duplicate or delayed webhooks, mismatched amount, forged client success; signature verification, unique event IDs, monotonic transitions, reconciliation.
- **Expiry races**: payment capture at/after expiry and background cleanup lag; database clock and locked revalidation, with automatic refund exception path.
- **Broken access control**: guessed venue/booking IDs, cross-vendor calendar or settlement access, role escalation; tenant scoping plus ownership and capability checks on every command/query.
- **OTP abuse/account takeover**: enumeration, SIM swap, brute force, resend floods; generic responses, limits, anomaly detection, session management, step-up for sensitive actions.
- **Financial abuse**: over-refund, duplicate refund, settlement paid twice, negative/overflow money, price tampering; locked balances, idempotency keys, `BIGINT` checks, immutable snapshots/ledger, maker-checker.
- **Timezone errors**: venue timezone changes, DST gaps/duplicates, midnight-crossing schedules, server locale dependence; IANA zone per venue, UTC instants, explicit local-date evaluation, timezone version/change policy, boundary tests. India starts with `Asia/Kolkata`, but do not hard-code it.
- **Schedule edges**: adjacent `[start,end)` bookings are allowed; overnight schedules, closures, leap days, duration increments and min/max advance windows need explicit tests.
- **Data leakage**: logs/webhooks/backups exposing KYC, bank, OTP, tokens; field redaction, encryption/tokenization, private buckets, signed URL TTL, least privilege and retention policy.
- **Webhook denial/replay**: raw-body limits, signature verification before work, timestamp tolerance where supported, durable dedupe, queue backpressure.
- **Mass assignment/state bypass**: DTO allowlists and command-specific endpoints; no generic Prisma object passthrough.
- **Availability scraping/DoS**: rate limits, bounded date/radius/duration queries, cached read models, query timeouts; hold creation requires authentication and stricter limits.
- **Deletion/audit**: vendor/user deletion conflicting with finance retention; pseudonymize where lawful and retain required transactional records.

## 12. Approved Phase 1 product/business defaults

These defaults unblock implementation. They remain configurable where noted and may be changed later through a reviewed ADR and migration rather than an implicit code change.

1. **Holds:** 7 minutes, server-authoritative, no extension in Phase 1, maximum two active holds per customer and one per facility/time request. Vendor offline bookings do not use holds; they claim inventory transactionally.
2. **Slots:** 30-minute grid; facility-configurable minimum duration default 60 minutes and maximum 240 minutes; 90-day booking horizon; online lead time default 30 minutes. Overnight schedules are represented as two local-date intervals.
3. **Inventory states:** active holds, blocks, `PAYMENT_PENDING`, `CONFIRMED`, `COMPLETED`, `NO_SHOW`, and `REFUND_PENDING` consume inventory. Cancellation releases inventory immediately after the cancellation transaction commits; refund completion is independent.
4. **Payments:** Razorpay is the first adapter, with immediate capture for Phase 1. Network/provider retries use the same idempotency key. A capture received after hold expiry confirms only if inventory remains free under lock; otherwise it triggers a full automatic refund and operations alert.
5. **Cancellation/refunds:** each venue selects a versioned platform-defined policy template. Default: full refundable booking components until 24 hours before start, 50% from 24 to 6 hours, and no refund inside 6 hours; gateway/platform fees are non-refundable except vendor/admin cancellation. Vendor cancellation returns the full customer-paid amount. Calculations use integer paise with deterministic half-up rounding at the final line level. Admin handles disputes with mandatory reason/audit.
6. **Merchant and taxes:** treat the platform as marketplace/payment facilitator and the vendor as supplier of the sports facility for the initial design. Keep tax postings configurable and require qualified Indian tax/legal review before production; no code may hard-code final GST/TDS rates or invoice ownership.
7. **Commission/settlement:** commission applies to pre-tax facility price after vendor-funded discounts; default 10% configurable per vendor/venue. Platform bears gateway fees for online payments initially. Eligibility is booking completion plus a 48-hour dispute buffer. Weekly settlements, INR 500 minimum payout, 5% rolling reserve for 14 days, negative balances carried forward. Manual adjustments and payouts above INR 50,000 require maker-checker approval.
8. **Offline bookings:** states are `UNPAID`, `CASH_PAID`, or `PAID_EXTERNALLY`; no payment-provider order is created. Platform commission still accrues on offline bookings to support the venue operating platform. Owner/manager may override price with a required reason; receptionist may use configured prices/discount limits only.
9. **Capacity:** every Phase 1 facility is exclusive single-party inventory. Divisible courts, classes, shared sessions, and capacity-based inventory are out of scope and require a new inventory model.
10. **Multi-sport pricing:** facility base pricing applies unless a sport-specific rule matches; sport-specific beats facility-wide, then explicit dated override, then priority and newest effective version. Duration/increment remain facility-wide because the physical inventory is shared.
11. **Timezone:** venue timezone is an IANA identifier and becomes immutable after the first hold/booking. A change requires an admin migration workflow that preserves existing UTC instants and explicitly rebuilds future schedules.
12. **Admin security:** MFA/step-up is mandatory for KYC, bank, refund, settlement, role, and impersonation actions. Support impersonation is disabled in initial release. Audit retention is seven years for financial/admin security events, subject to legal confirmation.
13. **Approval:** initial publication requires vendor, venue, facility, sport mapping, schedule, policy, and media approval. Material identity/location changes unpublish pending review; pricing/schedule changes are versioned and audited but do not require reapproval. Bank changes affect payout eligibility, not venue publication.
14. **Offline customers/privacy:** name and phone are required for phone/WhatsApp bookings; name only is allowed for walk-ins with vendor confirmation. Vendors see only operational contact data for their bookings. Default retention is three years after the last booking, then pseudonymization except legally required financial records; consent and retention require legal review.
15. **Coupons:** coupons do not stack in Phase 1. Funding source is explicit (`PLATFORM` or `VENDOR`) in the immutable snapshot. Refunds reverse the customer-paid portion and funded discount proportionally according to the cancellation policy; vendor payable never silently absorbs a platform-funded coupon.
16. **Payouts:** implement a provider-neutral payout port; select the production provider after compliance review. Bank accounts require verified beneficiary status, encrypted/tokenized storage, step-up authentication, audit, and a 48-hour cooling period after change. Failed payouts remain retryable with the same settlement idempotency key and never create a second settlement.

### Decisions intentionally deferred beyond Phase 1

- Final Indian GST/TDS, invoicing, merchant-of-record, privacy-retention, and payout-provider conclusions require qualified legal/compliance review before production launch.
- Capacity/shared-session inventory, split payments, loyalty, tournaments, coaching, and community features remain out of scope.

## 13. Recommended implementation sequence

### Phase A — decisions and executable data design

1. Review and decide the blocking business questions; publish ADRs for inventory locking, money/ledger, timezone, auth, payment, and settlements.
2. Convert this proposal into the first Prisma schema plus hand-written PostgreSQL migration constraints; add migration rollback/restore guidance.
3. Build schema-level tests against real PostgreSQL: exclusions, checks, idempotency uniqueness, append-only financial rules, and seed-free migration validation.

### Phase B — domain kernel and security foundation

4. Implement configuration, request IDs, audit/outbox, error contract, authentication/session rotation, RBAC/resource policies, and secrets/log redaction.
5. Implement venue/facility/sport separation, schedules/overrides, pricing quote snapshots, and timezone conversion library with boundary tests.
6. Implement the shared Inventory transaction service, holds/expiry, blocks, offline bookings, and booking state machine. Run deterministic concurrency integration tests before search/UI work.

### Phase C — money and operational APIs

7. Implement payment provider port plus one sandbox adapter, durable webhooks, payment-order state machine, reconciliation, and expiry/payment race handling.
8. Implement cancellation/refund commands, immutable ledger postings, refund reconciliation, and financial invariant tests.
9. Implement settlement calculation/approval/payout port and reconciliation after merchant-of-record/tax decisions are approved.
10. Expose versioned public/customer/vendor/admin REST resources with OpenAPI contract tests, authorization matrix tests, rate limits, and observability.
11. Build search/read-model caching only after authoritative hold and booking correctness is proven; validate cache loss/staleness cannot violate inventory.
12. Gate the first end-to-end implementation milestone on lint, strict typecheck, unit tests, real-PostgreSQL race tests, migration validation, webhook replay tests, security tests, and backup/restore rehearsal.

## Validation required before implementation approval

- Render and inspect the Mermaid ER diagram.
- Run `prisma format` and `prisma validate` after extracting the proposal into the eventual schema and supplying a test `DATABASE_URL`.
- Apply raw SQL migrations to a clean supported PostgreSQL version and migrate twice from scratch.
- Run overlap, hold expiry, offline/online, webhook replay, refund-limit, settlement duplication, money-boundary, and timezone boundary tests.
- Threat-model auth, vendor tenancy, webhook ingress, KYC storage, refunds, and settlements; record accepted residual risks.

