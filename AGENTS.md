# Getbooking Codex Instructions

## Mission
Build Getbooking Phase 1 as a production-grade sports venue booking marketplace with real-time availability and reliable vendor operations.

## Product scope
Phase 1 includes sports venues only: Box Cricket, Cricket Grounds, Football, Badminton, Pickleball, Table Tennis, and configurable future sports.

Do not add cars, restaurants, general events, tournaments, coaching, social feeds, or unrelated marketplace features unless explicitly requested.

## Applications
The platform will contain:
- Customer Web
- Customer Mobile App
- Vendor Mobile App
- Admin Web
- Shared Backend/API
- Shared PostgreSQL database

## Default stack
Unless a reviewed architecture decision changes this:
- TypeScript everywhere
- Next.js for customer web and admin web
- React Native for customer and vendor mobile apps
- NestJS for backend
- PostgreSQL + Prisma
- Redis for cache, temporary holds, and concurrency assistance
- S3-compatible object storage
- REST API v1
- OTP authentication

## Engineering rules
1. Never build the whole product in one pass.
2. Work only on the requested phase/task.
3. Before coding a phase, summarize dependencies, schema impact, APIs, security risks, edge cases, and tests.
4. Backend/database are the source of truth for availability, pricing, authorization, and payment state.
5. Never trust client-side availability or role checks.
6. Booking concurrency must be safe under simultaneous requests.
7. Do not confirm a booking from a payment success screen alone; verify payment server-side/webhook.
8. Store money as integer minor units (paise), never floating point.
9. Keep historical booking price snapshots immutable.
10. Use explicit booking state transitions and status history.
11. External providers must be behind adapters/interfaces.
12. Use strict TypeScript; avoid `any`.
13. Keep business rules outside controllers/UI components.
14. Use migrations for database changes.
15. Never commit secrets.
16. Do not expose KYC, banking, private vendor documents, OTPs, access tokens, or payment secrets.
17. Add tests for every critical booking/payment/authorization path.
18. Do not silently change architecture or business rules; document proposed changes first.

## Git workflow
- Do not develop directly on `main`.
- Use focused branches and pull requests.
- Keep commits small and descriptive.
- Run lint, typecheck, tests, and migrations validation before proposing merge.

## Required reading before work
Read these files before architecture or implementation work:
- `docs/PRODUCT_SPEC.md`
- `docs/ARCHITECTURE.md`
- `docs/BOOKING_ENGINE.md`
- `docs/UI_UX.md`

If a required business rule is unclear, identify it explicitly rather than inventing a silent assumption.
