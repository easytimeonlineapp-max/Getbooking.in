# Getbooking Phase 1 Product Specification

## Vision
Getbooking is an India-focused sports venue booking marketplace and venue operating platform.

The customer promise is simple: **find a place to play, see genuine availability, book, pay, and play.**

The vendor promise is: **manage inventory, fill empty slots, and grow revenue.**

## Phase 1 scope
Supported categories are configurable but initially include:
- Box Cricket
- Cricket Grounds
- Football
- Badminton
- Pickleball
- Table Tennis

## Core USP
Getbooking should behave as a real-time sports availability network, not merely a venue directory.

A customer should be able to select:
- location
- sport
- date
- start time
- duration

and receive venues/facilities that are actually bookable for that request.

## Product surfaces
### Customer Web
Primary acquisition, SEO, discovery, booking, account, cancellations, and reviews.

### Customer Mobile App
Fast repeat booking, favourites, notifications, booking management, and future loyalty/community features.

### Vendor Mobile App
Venue operations: calendar, online/offline bookings, blocked slots, pricing, customers, revenue, and settlements.

### Admin Web
Vendor verification, venue approval, marketplace operations, bookings, payments, refunds, settlements, disputes, reviews, support, and audit logs.

## Customer flow
Location → Sport → Date → Time → Search → Venue → Facility → Slot → Hold → Checkout → Payment → Verification → Confirmed Booking

## Customer MVP
- OTP authentication
- location detection/manual location
- sport selection
- search and filters
- list/map results
- venue detail
- facility selection
- live availability
- pricing and offers
- temporary slot hold
- checkout
- payment
- booking confirmation
- upcoming/past/cancelled bookings
- cancellation/refund status
- favourites
- verified booking reviews
- notifications
- directions/share/invoice

## Vendor MVP
- signup/login
- vendor onboarding
- business/KYC submission
- bank details
- venue setup
- facilities/courts
- supported sports
- operating hours
- base and time-based pricing
- photos and amenities
- cancellation policy
- calendar
- online bookings
- offline/phone/walk-in bookings
- blocked/maintenance slots
- price overrides
- customers
- basic revenue analytics
- settlement visibility
- notifications

## Admin MVP
- vendor application review
- KYC review
- venue approval/moderation
- users
- bookings
- payments
- refunds
- vendor settlements
- disputes/support
- reviews
- coupons/promotions
- sports/categories
- cities/localities
- amenities
- audit logs

## Important product rules
1. A Venue can contain multiple Facilities.
2. A Facility can support multiple Sports.
3. Offline vendor bookings consume the same inventory as customer online bookings.
4. Public availability must reflect confirmed bookings, active holds where required, maintenance, private blocks, and offline bookings.
5. Customers must not need an account merely to browse/search.
6. Authentication should happen when necessary for booking/account actions.
7. Prices shown before payment must clearly communicate the final payable breakdown.
8. Reviews should normally require a completed booking.
9. Financial history must remain auditable.
10. Venue publication requires admin verification/approval.

## Future, not MVP
Do not build yet:
- Play Now / last-minute marketplace automation
- Split Payment
- Join a Game
- Find Players
- Teams
- PlayPass
- loyalty points
- GB Score
- tournaments
- coaching marketplace
- corporate sports
- car rental
- restaurant/event booking
- AI pricing recommendations

The architecture should not unnecessarily block these future capabilities.

## Success criteria for the core engine
The first meaningful end-to-end milestone is complete when:
1. Vendor creates a venue and facility.
2. Vendor defines operating hours and price.
3. Customer searches that sport/date/time and sees it.
4. Vendor blocks the slot and it disappears from customer availability.
5. Vendor unblocks it and it becomes available.
6. Customer creates a temporary hold.
7. A second customer cannot successfully acquire the same inventory.
8. Payment is verified server-side.
9. Booking becomes confirmed exactly once.
10. Vendor calendar updates immediately.
