# Phase A–C Backend Foundation

This branch implements the reviewed backend foundation only. It does not add frontend screens, production credentials, or deployment configuration.

## Included

- strict TypeScript/NestJS workspace and `/api/v1` bootstrap;
- Prisma schema for identity, vendor tenancy, venues, facilities, multi-sport mappings, schedules, pricing, holds, blocks, bookings, immutable pricing, payments, webhooks, refunds, ledger, and settlements;
- generated baseline PostgreSQL migration plus raw checks, GiST exclusion constraints, partial indexes, and append-only triggers;
- per-facility PostgreSQL advisory-lock transaction strategy for online holds, offline bookings, conflict checks, expiry, and paid-hold conversion;
- explicit booking state transitions and inventory-consuming states;
- branded bigint-paise utilities;
- server-side vendor permission/ownership primitives with MFA step-up;
- payment provider port, Razorpay signature verification/normalization boundary, durable webhook deduplication, refund balance locking, and draft settlement batching;
- unit tests for money, booking transitions, inventory consumption semantics, and webhook authentication.

## Intentionally incomplete before production

- Razorpay HTTP order/refund calls are fail-closed placeholders until sandbox credentials and outbound HTTP policy are configured.
- Qualified Indian legal/tax/privacy review is required for GST/TDS, invoicing, merchant-of-record, and retention rules.
- Real PostgreSQL migration/concurrency tests require a provisioned test database and will be added before inventory endpoints are exposed.
- OTP transport, object storage, notification providers, full REST controllers/OpenAPI, and deployment infrastructure belong to subsequent focused PRs built on this foundation.

## Validation

From the repository root:

```powershell
pnpm install
$env:DATABASE_URL='postgresql://postgres:postgres@localhost:5432/getbooking'
pnpm prisma:validate
pnpm typecheck
pnpm test
pnpm lint
pnpm format:check
```

