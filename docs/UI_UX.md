# Getbooking Phase 1 UI/UX Direction

## Experience principle
Customer UX should answer: **Where can I actually play at the time I want?**

Vendor UX should answer: **What is happening at my venue today, and what can I change quickly?**

Admin UX should prioritize safety, traceability, and operational control.

## Customer visual direction
- mobile-first
- clean, energetic, modern
- strong sports photography
- simple cards
- clear prices
- large touch targets
- limited navigation clutter
- obvious availability states
- consistent primary CTA: Book Now / Continue

Do not copy competitor branding or layouts.

## Customer navigation
Suggested mobile tabs:
- Home
- Explore
- Bookings
- Offers
- Account

## Home
Primary booking search above the fold:
- location
- sport
- date
- time
- Find Available Venues

Secondary sections:
- Play Now (future or feature-flagged)
- Last Minute Deals (future/feature-flagged)
- Popular Sports
- Available Near You
- Top Rated
- Recently Viewed

## Search results
Each venue result should make the searched time easy to evaluate without opening every venue.

Card content:
- image
- venue name
- verified badge
- rating
- distance/locality
- sport/facility type
- requested-slot availability
- price
- concise amenities
- CTA

Support List and Map views.

## Venue detail
Suggested order:
1. image gallery
2. venue name/rating/verified state
3. locality/distance/directions
4. supported sports
5. amenities
6. facility selection
7. date selection
8. available time slots + prices
9. policies/rules
10. reviews
11. location

On mobile, show a sticky price + Book Now area when relevant.

## Slot component states
A reusable time-slot component must support:
- available
- selected
- booked/unavailable
- blocked
- discounted
- disabled

Do not communicate state using color alone.

## Checkout
Keep checkout short and explicit:
- venue/facility/sport
- date/time/duration
- pricing breakdown
- coupon
- cancellation summary
- final payable amount
- payment CTA

Avoid surprise charges.

## Booking confirmation
Show:
- confirmed state
- booking ID
- venue
- facility
- date/time
- directions
- share booking
- add to calendar where supported
- support/contact venue

## Vendor mobile navigation
Suggested tabs:
- Dashboard
- Calendar
- Bookings
- Customers
- More

Provide a prominent Add Booking action for phone/walk-in reservations.

## Vendor dashboard
Prioritize:
- today's booking count
- today's revenue
- occupancy
- next booking
- today's schedule
- quick actions: Add Booking, Block Slot, Change Price

## Vendor calendar
This is a core product screen.

It should make facility/time/state visible quickly and support actions on a slot:
- add offline booking
- block/unblock
- maintenance
- change price
- discount
- view booking

Speed is more important than decorative UI.

## Vendor onboarding
Wizard:
1. business details
2. KYC
3. bank details
4. venue
5. facilities
6. sports
7. opening hours
8. pricing
9. amenities
10. photos
11. cancellation policy
12. submit for review

## Admin UX
Desktop-first, information-dense, safe.

Core areas:
- dashboard
- vendor verification
- venue moderation
- bookings
- payments/refunds
- settlements
- users
- support/disputes
- reviews
- promotions
- catalog settings
- audit logs

Sensitive actions should require confirmation and create audit records.

## Design system
Create reusable tokens/components for:
- typography
- spacing
- semantic colors
- radius/elevation
- buttons
- forms
- chips
- venue cards
- sport chips
- time slots
- price display
- badges
- rating
- navigation
- sheets/modals
- skeleton loaders
- empty/error states
- toasts

## Accessibility
- adequate contrast
- keyboard support on web
- semantic HTML
- screen-reader labels
- large touch targets
- meaningful errors
- state not represented by color alone

## UX success target
A returning customer should ideally be able to go from opening the product to selecting a valid bookable slot in well under a minute when they already know their sport/location/time.
