# Getbooking Phase 1 Architecture

## Architectural principle
Use one shared backend and one authoritative database for all transactional inventory.

Frontends:
- Customer Web
- Customer Mobile
- Vendor Mobile
- Admin Web

All frontends consume the same versioned API.

## Initial deployment model
Use a modular monolith for the backend. Do not introduce microservices during MVP unless a concrete scale or isolation requirement justifies it.

## Proposed stack
- TypeScript
- Next.js: customer web, admin web
- React Native: customer app, vendor app
- NestJS: backend
- PostgreSQL: primary relational database
- Prisma: ORM/migrations
- Redis: cache, temporary holds, rate limiting, distributed coordination where appropriate
- S3-compatible object storage: venue images and private documents
- REST `/api/v1`

## Suggested monorepo
```text
apps/
  customer-web/
  admin-web/
  customer-mobile/
  vendor-mobile/
services/
  api/
packages/
  ui/
  types/
  validation/
  config/
docs/
infrastructure/
```

## Backend domains
Suggested NestJS modules/domains:
- auth
- users
- vendors
- venues
- facilities
- sports
- geo
- schedules
- pricing
- availability
- holds
- bookings
- payments
- refunds
- settlements
- coupons
- reviews
- favourites
- notifications
- support
- admin
- audit

Business logic should live in domain/application services, not controllers.

## Data model overview
Core relationships:

Vendor → many Venues

Venue → many Facilities

Facility ↔ many Sports

Facility → Schedules / Pricing Rules / Availability Overrides

Customer → Bookings

Booking → Facility + Sport + immutable pricing snapshot + payment/refund history

## Search and availability
Search combines:
- sport
- location/radius
- venue/facility publication state
- requested date/time/duration
- schedule
- overrides/blocks
- bookings
- active holds where applicable
- calculated price

Search may use cached discovery data, but final slot hold must always revalidate authoritative availability server-side.

## Authentication
Customer: phone OTP first, optional email/profile later.

Vendor/Admin: secure authentication with stronger controls. Architecture should support MFA for sensitive roles.

Use short-lived access tokens and secure refresh-token rotation/revocation strategy.

## Authorization
Implement RBAC server-side.

Roles initially:
- CUSTOMER
- VENDOR_OWNER
- VENDOR_MANAGER
- VENDOR_RECEPTIONIST
- VENDOR_ACCOUNTANT
- ADMIN
- SUPER_ADMIN
- SUPPORT_AGENT

Resource ownership checks are required in addition to role checks.

## Money
Use integer paise for INR.

Never use floating-point money calculations.

Persist immutable financial snapshots for bookings, discounts, fees, taxes, commissions, refunds, and vendor payable amounts.

## Payment integration
Define a PaymentProvider interface/adapter so Razorpay, Cashfree, or another provider can be swapped without rewriting booking domain logic.

Payment webhooks must be authenticated, idempotent, replay-safe, and auditable.

## Files
Public venue images may use CDN-backed object storage.

KYC/bank/vendor documents must be private, encrypted as appropriate, and retrieved via authorization checks/short-lived signed URLs.

## Observability
Plan for:
- structured logs
- request IDs
- error monitoring
- health endpoints
- audit logs
- booking transition logs
- webhook logs
- performance metrics

Never log secrets, OTPs, bank account numbers, or sensitive KYC payloads.

## SEO
Customer web must support crawlable city/sport and venue pages.

Examples:
- `/ahmedabad/box-cricket`
- `/ahmedabad/pickleball`
- `/venue/velocity-sports-arena-ahmedabad`

Checkout, account, vendor, and admin pages should not be indexed.

## First architecture task for Codex
Before generating application code, produce:
1. domain model
2. ER diagram
3. proposed Prisma schema
4. indexes and constraints
5. API/module boundaries
6. booking concurrency strategy
7. unresolved business rules
8. security risks
9. phased implementation plan

Stop after the architecture proposal and wait for review.
