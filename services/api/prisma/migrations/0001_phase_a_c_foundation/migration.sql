-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

-- CreateEnum
CREATE TYPE "PlatformRole" AS ENUM ('CUSTOMER', 'ADMIN', 'SUPER_ADMIN', 'SUPPORT_AGENT');

-- CreateEnum
CREATE TYPE "VendorRole" AS ENUM ('OWNER', 'MANAGER', 'RECEPTIONIST', 'ACCOUNTANT');

-- CreateEnum
CREATE TYPE "ApprovalStatus" AS ENUM ('DRAFT', 'PENDING', 'APPROVED', 'REJECTED', 'SUSPENDED');

-- CreateEnum
CREATE TYPE "HoldStatus" AS ENUM ('ACTIVE', 'CONVERTED', 'EXPIRED', 'RELEASED');

-- CreateEnum
CREATE TYPE "BookingChannel" AS ENUM ('CUSTOMER_WEB', 'CUSTOMER_APP', 'VENDOR_PHONE', 'VENDOR_WALK_IN', 'VENDOR_WHATSAPP', 'ADMIN');

-- CreateEnum
CREATE TYPE "BookingStatus" AS ENUM ('PAYMENT_PENDING', 'CONFIRMED', 'COMPLETED', 'EXPIRED', 'PAYMENT_FAILED', 'CANCELLED_BY_CUSTOMER', 'CANCELLED_BY_VENDOR', 'CANCELLED_BY_ADMIN', 'NO_SHOW', 'REFUND_PENDING', 'REFUNDED');

-- CreateEnum
CREATE TYPE "PaymentStatus" AS ENUM ('CREATED', 'PENDING', 'AUTHORIZED', 'CAPTURED', 'FAILED', 'CANCELLED');

-- CreateEnum
CREATE TYPE "RefundStatus" AS ENUM ('REQUESTED', 'PROCESSING', 'SUCCEEDED', 'FAILED', 'CANCELLED');

-- CreateEnum
CREATE TYPE "SettlementStatus" AS ENUM ('DRAFT', 'APPROVED', 'PROCESSING', 'PAID', 'FAILED', 'CANCELLED');

-- CreateEnum
CREATE TYPE "OverrideKind" AS ENUM ('OPEN', 'CLOSED', 'PRICE_OVERRIDE');

-- CreateTable
CREATE TABLE "users" (
    "id" UUID NOT NULL,
    "phone_e164" TEXT NOT NULL,
    "email" TEXT,
    "platform_roles" "PlatformRole"[] DEFAULT ARRAY['CUSTOMER']::"PlatformRole"[],
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "refresh_sessions" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "token_hash" TEXT NOT NULL,
    "family_id" UUID NOT NULL,
    "expires_at" TIMESTAMPTZ(6) NOT NULL,
    "revoked_at" TIMESTAMPTZ(6),
    "replaced_by_id" UUID,

    CONSTRAINT "refresh_sessions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "vendor_organizations" (
    "id" UUID NOT NULL,
    "legal_name" TEXT NOT NULL,
    "status" "ApprovalStatus" NOT NULL DEFAULT 'DRAFT',
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "vendor_organizations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "vendor_memberships" (
    "vendor_id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "role" "VendorRole" NOT NULL,
    "active" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "vendor_memberships_pkey" PRIMARY KEY ("vendor_id","user_id")
);

-- CreateTable
CREATE TABLE "sports" (
    "id" UUID NOT NULL,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "active" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "sports_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "venues" (
    "id" UUID NOT NULL,
    "vendor_id" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "timezone" TEXT NOT NULL,
    "latitude" DECIMAL(9,6) NOT NULL,
    "longitude" DECIMAL(9,6) NOT NULL,
    "status" "ApprovalStatus" NOT NULL DEFAULT 'DRAFT',
    "published_at" TIMESTAMPTZ(6),

    CONSTRAINT "venues_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "facilities" (
    "id" UUID NOT NULL,
    "venue_id" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "minimum_duration_minutes" INTEGER NOT NULL DEFAULT 60,
    "maximum_duration_minutes" INTEGER NOT NULL DEFAULT 240,
    "booking_increment_minutes" INTEGER NOT NULL DEFAULT 30,

    CONSTRAINT "facilities_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "facility_sports" (
    "facility_id" UUID NOT NULL,
    "sport_id" UUID NOT NULL,
    "active" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "facility_sports_pkey" PRIMARY KEY ("facility_id","sport_id")
);

-- CreateTable
CREATE TABLE "operating_schedules" (
    "id" UUID NOT NULL,
    "facility_id" UUID NOT NULL,
    "weekday" INTEGER NOT NULL,
    "local_start" TIME(0) NOT NULL,
    "local_end" TIME(0) NOT NULL,
    "effective_from" DATE NOT NULL,
    "effective_to" DATE,

    CONSTRAINT "operating_schedules_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "availability_overrides" (
    "id" UUID NOT NULL,
    "facility_id" UUID NOT NULL,
    "starts_at" TIMESTAMPTZ(6) NOT NULL,
    "ends_at" TIMESTAMPTZ(6) NOT NULL,
    "kind" "OverrideKind" NOT NULL,
    "reason" TEXT,

    CONSTRAINT "availability_overrides_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "pricing_rules" (
    "id" UUID NOT NULL,
    "facility_id" UUID NOT NULL,
    "sport_id" UUID,
    "priority" INTEGER NOT NULL,
    "starts_at" TIMESTAMPTZ(6) NOT NULL,
    "ends_at" TIMESTAMPTZ(6),
    "amount_paise" BIGINT NOT NULL,
    "rule" JSONB NOT NULL,

    CONSTRAINT "pricing_rules_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "inventory_holds" (
    "id" UUID NOT NULL,
    "facility_id" UUID NOT NULL,
    "sport_id" UUID NOT NULL,
    "customer_id" UUID NOT NULL,
    "starts_at" TIMESTAMPTZ(6) NOT NULL,
    "ends_at" TIMESTAMPTZ(6) NOT NULL,
    "expires_at" TIMESTAMPTZ(6) NOT NULL,
    "status" "HoldStatus" NOT NULL DEFAULT 'ACTIVE',
    "idempotency_key" TEXT NOT NULL,
    "quote_snapshot" JSONB NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "inventory_holds_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "inventory_blocks" (
    "id" UUID NOT NULL,
    "facility_id" UUID NOT NULL,
    "starts_at" TIMESTAMPTZ(6) NOT NULL,
    "ends_at" TIMESTAMPTZ(6) NOT NULL,
    "reason" TEXT NOT NULL,
    "released_at" TIMESTAMPTZ(6),

    CONSTRAINT "inventory_blocks_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "bookings" (
    "id" UUID NOT NULL,
    "public_code" TEXT NOT NULL,
    "hold_id" UUID,
    "facility_id" UUID NOT NULL,
    "sport_id" UUID NOT NULL,
    "customer_id" UUID,
    "starts_at" TIMESTAMPTZ(6) NOT NULL,
    "ends_at" TIMESTAMPTZ(6) NOT NULL,
    "channel" "BookingChannel" NOT NULL,
    "status" "BookingStatus" NOT NULL,
    "contact_snapshot" JSONB NOT NULL,
    "policy_snapshot" JSONB NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "bookings_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "booking_price_snapshots" (
    "booking_id" UUID NOT NULL,
    "currency" TEXT NOT NULL DEFAULT 'INR',
    "base_paise" BIGINT NOT NULL,
    "discount_paise" BIGINT NOT NULL,
    "fee_paise" BIGINT NOT NULL,
    "tax_paise" BIGINT NOT NULL,
    "total_paise" BIGINT NOT NULL,
    "commission_paise" BIGINT NOT NULL,
    "vendor_payable_paise" BIGINT NOT NULL,
    "line_items" JSONB NOT NULL,

    CONSTRAINT "booking_price_snapshots_pkey" PRIMARY KEY ("booking_id")
);

-- CreateTable
CREATE TABLE "booking_status_history" (
    "id" BIGSERIAL NOT NULL,
    "booking_id" UUID NOT NULL,
    "from_status" "BookingStatus",
    "to_status" "BookingStatus" NOT NULL,
    "actor_user_id" UUID,
    "reason" TEXT,
    "metadata" JSONB,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "booking_status_history_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "payment_orders" (
    "id" UUID NOT NULL,
    "booking_id" UUID NOT NULL,
    "provider" TEXT NOT NULL,
    "provider_order_id" TEXT,
    "idempotency_key" TEXT NOT NULL,
    "amount_paise" BIGINT NOT NULL,
    "currency" TEXT NOT NULL DEFAULT 'INR',
    "status" "PaymentStatus" NOT NULL DEFAULT 'CREATED',

    CONSTRAINT "payment_orders_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "payment_transactions" (
    "id" UUID NOT NULL,
    "payment_order_id" UUID NOT NULL,
    "provider_payment_id" TEXT NOT NULL,
    "kind" TEXT NOT NULL,
    "amount_paise" BIGINT NOT NULL,
    "payload" JSONB NOT NULL,
    "occurred_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "payment_transactions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "webhook_events" (
    "id" UUID NOT NULL,
    "provider" TEXT NOT NULL,
    "provider_event_id" TEXT NOT NULL,
    "payment_order_id" UUID,
    "event_type" TEXT NOT NULL,
    "payload" JSONB NOT NULL,
    "received_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "processed_at" TIMESTAMPTZ(6),
    "processing_error" TEXT,

    CONSTRAINT "webhook_events_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "refunds" (
    "id" UUID NOT NULL,
    "payment_order_id" UUID NOT NULL,
    "idempotency_key" TEXT NOT NULL,
    "provider_refund_id" TEXT,
    "amount_paise" BIGINT NOT NULL,
    "status" "RefundStatus" NOT NULL DEFAULT 'REQUESTED',
    "reason" TEXT NOT NULL,

    CONSTRAINT "refunds_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ledger_entries" (
    "id" BIGSERIAL NOT NULL,
    "booking_id" UUID,
    "account_code" TEXT NOT NULL,
    "direction" TEXT NOT NULL,
    "amount_paise" BIGINT NOT NULL,
    "currency" TEXT NOT NULL DEFAULT 'INR',
    "reference_type" TEXT NOT NULL,
    "reference_id" TEXT NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ledger_entries_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "settlements" (
    "id" UUID NOT NULL,
    "vendor_id" UUID NOT NULL,
    "period_start" TIMESTAMPTZ(6) NOT NULL,
    "period_end" TIMESTAMPTZ(6) NOT NULL,
    "amount_paise" BIGINT NOT NULL,
    "status" "SettlementStatus" NOT NULL DEFAULT 'DRAFT',
    "provider_transfer_id" TEXT,

    CONSTRAINT "settlements_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "settlement_lines" (
    "id" UUID NOT NULL,
    "settlement_id" UUID NOT NULL,
    "booking_id" UUID NOT NULL,
    "type" TEXT NOT NULL,
    "amount_paise" BIGINT NOT NULL,

    CONSTRAINT "settlement_lines_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "users_phone_e164_key" ON "users"("phone_e164");

-- CreateIndex
CREATE UNIQUE INDEX "users_email_key" ON "users"("email");

-- CreateIndex
CREATE UNIQUE INDEX "refresh_sessions_token_hash_key" ON "refresh_sessions"("token_hash");

-- CreateIndex
CREATE INDEX "refresh_sessions_user_id_family_id_idx" ON "refresh_sessions"("user_id", "family_id");

-- CreateIndex
CREATE INDEX "refresh_sessions_expires_at_idx" ON "refresh_sessions"("expires_at");

-- CreateIndex
CREATE INDEX "vendor_memberships_user_id_active_idx" ON "vendor_memberships"("user_id", "active");

-- CreateIndex
CREATE UNIQUE INDEX "sports_code_key" ON "sports"("code");

-- CreateIndex
CREATE UNIQUE INDEX "venues_slug_key" ON "venues"("slug");

-- CreateIndex
CREATE INDEX "venues_vendor_id_status_idx" ON "venues"("vendor_id", "status");

-- CreateIndex
CREATE INDEX "facilities_venue_id_active_idx" ON "facilities"("venue_id", "active");

-- CreateIndex
CREATE UNIQUE INDEX "facilities_venue_id_name_key" ON "facilities"("venue_id", "name");

-- CreateIndex
CREATE INDEX "facility_sports_sport_id_active_facility_id_idx" ON "facility_sports"("sport_id", "active", "facility_id");

-- CreateIndex
CREATE INDEX "operating_schedules_facility_id_weekday_effective_from_effe_idx" ON "operating_schedules"("facility_id", "weekday", "effective_from", "effective_to");

-- CreateIndex
CREATE INDEX "availability_overrides_facility_id_starts_at_ends_at_idx" ON "availability_overrides"("facility_id", "starts_at", "ends_at");

-- CreateIndex
CREATE INDEX "pricing_rules_facility_id_sport_id_starts_at_ends_at_priori_idx" ON "pricing_rules"("facility_id", "sport_id", "starts_at", "ends_at", "priority");

-- CreateIndex
CREATE INDEX "inventory_holds_facility_id_starts_at_ends_at_status_expire_idx" ON "inventory_holds"("facility_id", "starts_at", "ends_at", "status", "expires_at");

-- CreateIndex
CREATE INDEX "inventory_holds_expires_at_status_idx" ON "inventory_holds"("expires_at", "status");

-- CreateIndex
CREATE UNIQUE INDEX "inventory_holds_customer_id_idempotency_key_key" ON "inventory_holds"("customer_id", "idempotency_key");

-- CreateIndex
CREATE INDEX "inventory_blocks_facility_id_starts_at_ends_at_idx" ON "inventory_blocks"("facility_id", "starts_at", "ends_at");

-- CreateIndex
CREATE UNIQUE INDEX "bookings_public_code_key" ON "bookings"("public_code");

-- CreateIndex
CREATE UNIQUE INDEX "bookings_hold_id_key" ON "bookings"("hold_id");

-- CreateIndex
CREATE INDEX "bookings_facility_id_starts_at_ends_at_status_idx" ON "bookings"("facility_id", "starts_at", "ends_at", "status");

-- CreateIndex
CREATE INDEX "bookings_customer_id_created_at_idx" ON "bookings"("customer_id", "created_at");

-- CreateIndex
CREATE INDEX "booking_status_history_booking_id_created_at_idx" ON "booking_status_history"("booking_id", "created_at");

-- CreateIndex
CREATE UNIQUE INDEX "payment_orders_idempotency_key_key" ON "payment_orders"("idempotency_key");

-- CreateIndex
CREATE INDEX "payment_orders_booking_id_status_idx" ON "payment_orders"("booking_id", "status");

-- CreateIndex
CREATE UNIQUE INDEX "payment_orders_provider_provider_order_id_key" ON "payment_orders"("provider", "provider_order_id");

-- CreateIndex
CREATE INDEX "payment_transactions_payment_order_id_occurred_at_idx" ON "payment_transactions"("payment_order_id", "occurred_at");

-- CreateIndex
CREATE UNIQUE INDEX "payment_transactions_provider_payment_id_kind_key" ON "payment_transactions"("provider_payment_id", "kind");

-- CreateIndex
CREATE INDEX "webhook_events_processed_at_received_at_idx" ON "webhook_events"("processed_at", "received_at");

-- CreateIndex
CREATE UNIQUE INDEX "webhook_events_provider_provider_event_id_key" ON "webhook_events"("provider", "provider_event_id");

-- CreateIndex
CREATE UNIQUE INDEX "refunds_idempotency_key_key" ON "refunds"("idempotency_key");

-- CreateIndex
CREATE INDEX "refunds_payment_order_id_status_idx" ON "refunds"("payment_order_id", "status");

-- CreateIndex
CREATE UNIQUE INDEX "refunds_payment_order_id_provider_refund_id_key" ON "refunds"("payment_order_id", "provider_refund_id");

-- CreateIndex
CREATE INDEX "ledger_entries_booking_id_created_at_idx" ON "ledger_entries"("booking_id", "created_at");

-- CreateIndex
CREATE UNIQUE INDEX "ledger_entries_reference_type_reference_id_account_code_dir_key" ON "ledger_entries"("reference_type", "reference_id", "account_code", "direction");

-- CreateIndex
CREATE UNIQUE INDEX "settlements_provider_transfer_id_key" ON "settlements"("provider_transfer_id");

-- CreateIndex
CREATE INDEX "settlements_vendor_id_status_period_end_idx" ON "settlements"("vendor_id", "status", "period_end");

-- CreateIndex
CREATE INDEX "settlement_lines_settlement_id_idx" ON "settlement_lines"("settlement_id");

-- CreateIndex
CREATE UNIQUE INDEX "settlement_lines_booking_id_type_key" ON "settlement_lines"("booking_id", "type");

-- AddForeignKey
ALTER TABLE "refresh_sessions" ADD CONSTRAINT "refresh_sessions_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "vendor_memberships" ADD CONSTRAINT "vendor_memberships_vendor_id_fkey" FOREIGN KEY ("vendor_id") REFERENCES "vendor_organizations"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "vendor_memberships" ADD CONSTRAINT "vendor_memberships_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "venues" ADD CONSTRAINT "venues_vendor_id_fkey" FOREIGN KEY ("vendor_id") REFERENCES "vendor_organizations"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "facilities" ADD CONSTRAINT "facilities_venue_id_fkey" FOREIGN KEY ("venue_id") REFERENCES "venues"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "facility_sports" ADD CONSTRAINT "facility_sports_facility_id_fkey" FOREIGN KEY ("facility_id") REFERENCES "facilities"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "facility_sports" ADD CONSTRAINT "facility_sports_sport_id_fkey" FOREIGN KEY ("sport_id") REFERENCES "sports"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "operating_schedules" ADD CONSTRAINT "operating_schedules_facility_id_fkey" FOREIGN KEY ("facility_id") REFERENCES "facilities"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "availability_overrides" ADD CONSTRAINT "availability_overrides_facility_id_fkey" FOREIGN KEY ("facility_id") REFERENCES "facilities"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "pricing_rules" ADD CONSTRAINT "pricing_rules_facility_id_fkey" FOREIGN KEY ("facility_id") REFERENCES "facilities"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "pricing_rules" ADD CONSTRAINT "pricing_rules_sport_id_fkey" FOREIGN KEY ("sport_id") REFERENCES "sports"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "inventory_holds" ADD CONSTRAINT "inventory_holds_facility_id_fkey" FOREIGN KEY ("facility_id") REFERENCES "facilities"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "inventory_holds" ADD CONSTRAINT "inventory_holds_sport_id_fkey" FOREIGN KEY ("sport_id") REFERENCES "sports"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "inventory_holds" ADD CONSTRAINT "inventory_holds_customer_id_fkey" FOREIGN KEY ("customer_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "inventory_blocks" ADD CONSTRAINT "inventory_blocks_facility_id_fkey" FOREIGN KEY ("facility_id") REFERENCES "facilities"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "bookings" ADD CONSTRAINT "bookings_hold_id_fkey" FOREIGN KEY ("hold_id") REFERENCES "inventory_holds"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "bookings" ADD CONSTRAINT "bookings_facility_id_fkey" FOREIGN KEY ("facility_id") REFERENCES "facilities"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "bookings" ADD CONSTRAINT "bookings_sport_id_fkey" FOREIGN KEY ("sport_id") REFERENCES "sports"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "bookings" ADD CONSTRAINT "bookings_customer_id_fkey" FOREIGN KEY ("customer_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "booking_price_snapshots" ADD CONSTRAINT "booking_price_snapshots_booking_id_fkey" FOREIGN KEY ("booking_id") REFERENCES "bookings"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "booking_status_history" ADD CONSTRAINT "booking_status_history_booking_id_fkey" FOREIGN KEY ("booking_id") REFERENCES "bookings"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "payment_orders" ADD CONSTRAINT "payment_orders_booking_id_fkey" FOREIGN KEY ("booking_id") REFERENCES "bookings"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "payment_transactions" ADD CONSTRAINT "payment_transactions_payment_order_id_fkey" FOREIGN KEY ("payment_order_id") REFERENCES "payment_orders"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "webhook_events" ADD CONSTRAINT "webhook_events_payment_order_id_fkey" FOREIGN KEY ("payment_order_id") REFERENCES "payment_orders"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "refunds" ADD CONSTRAINT "refunds_payment_order_id_fkey" FOREIGN KEY ("payment_order_id") REFERENCES "payment_orders"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ledger_entries" ADD CONSTRAINT "ledger_entries_booking_id_fkey" FOREIGN KEY ("booking_id") REFERENCES "bookings"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "settlements" ADD CONSTRAINT "settlements_vendor_id_fkey" FOREIGN KEY ("vendor_id") REFERENCES "vendor_organizations"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "settlement_lines" ADD CONSTRAINT "settlement_lines_settlement_id_fkey" FOREIGN KEY ("settlement_id") REFERENCES "settlements"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "settlement_lines" ADD CONSTRAINT "settlement_lines_booking_id_fkey" FOREIGN KEY ("booking_id") REFERENCES "bookings"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- PostgreSQL-only correctness constraints that Prisma cannot express.
CREATE EXTENSION IF NOT EXISTS btree_gist;

ALTER TABLE "venues" ADD CONSTRAINT "venues_timezone_nonempty" CHECK (length("timezone") > 0);
ALTER TABLE "facilities" ADD CONSTRAINT "facility_durations_valid" CHECK (
  "minimum_duration_minutes" > 0
  AND "maximum_duration_minutes" >= "minimum_duration_minutes"
  AND "booking_increment_minutes" > 0
);
ALTER TABLE "operating_schedules" ADD CONSTRAINT "schedule_weekday_valid" CHECK ("weekday" BETWEEN 0 AND 6);
ALTER TABLE "operating_schedules" ADD CONSTRAINT "schedule_effective_range_valid" CHECK ("effective_to" IS NULL OR "effective_to" >= "effective_from");
ALTER TABLE "availability_overrides" ADD CONSTRAINT "override_interval_valid" CHECK ("starts_at" < "ends_at");
ALTER TABLE "pricing_rules" ADD CONSTRAINT "pricing_nonnegative" CHECK ("amount_paise" >= 0);
ALTER TABLE "pricing_rules" ADD CONSTRAINT "pricing_effective_range_valid" CHECK ("ends_at" IS NULL OR "starts_at" < "ends_at");
ALTER TABLE "inventory_holds" ADD CONSTRAINT "hold_interval_valid" CHECK ("starts_at" < "ends_at" AND "expires_at" > "created_at");
ALTER TABLE "inventory_blocks" ADD CONSTRAINT "block_interval_valid" CHECK ("starts_at" < "ends_at");
ALTER TABLE "bookings" ADD CONSTRAINT "booking_interval_valid" CHECK ("starts_at" < "ends_at");
ALTER TABLE "booking_price_snapshots" ADD CONSTRAINT "price_snapshot_nonnegative" CHECK (
  "base_paise" >= 0 AND "discount_paise" >= 0 AND "fee_paise" >= 0
  AND "tax_paise" >= 0 AND "total_paise" >= 0 AND "commission_paise" >= 0
  AND "vendor_payable_paise" >= 0 AND "currency" = 'INR'
);
ALTER TABLE "payment_orders" ADD CONSTRAINT "payment_order_positive" CHECK ("amount_paise" > 0 AND "currency" = 'INR');
ALTER TABLE "payment_transactions" ADD CONSTRAINT "payment_transaction_positive" CHECK ("amount_paise" > 0);
ALTER TABLE "refunds" ADD CONSTRAINT "refund_positive" CHECK ("amount_paise" > 0);
ALTER TABLE "ledger_entries" ADD CONSTRAINT "ledger_entry_positive" CHECK ("amount_paise" > 0 AND "currency" = 'INR' AND "direction" IN ('DEBIT', 'CREDIT'));

-- Adjacent half-open intervals are valid; overlapping consuming bookings are not.
ALTER TABLE "bookings" ADD CONSTRAINT "bookings_no_inventory_overlap"
  EXCLUDE USING gist (
    "facility_id" WITH =,
    tstzrange("starts_at", "ends_at", '[)') WITH &&
  ) WHERE ("status" IN ('PAYMENT_PENDING', 'CONFIRMED', 'COMPLETED', 'NO_SHOW', 'REFUND_PENDING'));

ALTER TABLE "inventory_blocks" ADD CONSTRAINT "blocks_no_overlap_each_other"
  EXCLUDE USING gist (
    "facility_id" WITH =,
    tstzrange("starts_at", "ends_at", '[)') WITH &&
  ) WHERE ("released_at" IS NULL);

-- Active/non-expired hold conflicts and cross-table conflicts are checked while
-- holding the same per-facility transaction lock in InventoryService.
CREATE INDEX "holds_active_interval_gist" ON "inventory_holds"
  USING gist ("facility_id", tstzrange("starts_at", "ends_at", '[)'))
  WHERE "status" = 'ACTIVE';
CREATE INDEX "bookings_customer_recent" ON "bookings" ("customer_id", "created_at" DESC)
  WHERE "customer_id" IS NOT NULL;
CREATE INDEX "webhooks_unprocessed" ON "webhook_events" ("received_at")
  WHERE "processed_at" IS NULL;

-- Immutable financial/history records may only be corrected by an audited,
-- explicitly enabled maintenance transaction.
CREATE FUNCTION reject_immutable_mutation() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF current_setting('app.allow_immutable_mutation', true) IS DISTINCT FROM 'on' THEN
    RAISE EXCEPTION '% is append-only', TG_TABLE_NAME USING ERRCODE = '55000';
  END IF;
  RETURN COALESCE(NEW, OLD);
END;
$$;

CREATE TRIGGER "booking_price_snapshots_immutable" BEFORE UPDATE OR DELETE ON "booking_price_snapshots"
  FOR EACH ROW EXECUTE FUNCTION reject_immutable_mutation();
CREATE TRIGGER "booking_status_history_immutable" BEFORE UPDATE OR DELETE ON "booking_status_history"
  FOR EACH ROW EXECUTE FUNCTION reject_immutable_mutation();
CREATE TRIGGER "payment_transactions_immutable" BEFORE UPDATE OR DELETE ON "payment_transactions"
  FOR EACH ROW EXECUTE FUNCTION reject_immutable_mutation();
CREATE TRIGGER "ledger_entries_immutable" BEFORE UPDATE OR DELETE ON "ledger_entries"
  FOR EACH ROW EXECUTE FUNCTION reject_immutable_mutation();
CREATE TRIGGER "settlement_lines_immutable" BEFORE UPDATE OR DELETE ON "settlement_lines"
  FOR EACH ROW EXECUTE FUNCTION reject_immutable_mutation();

