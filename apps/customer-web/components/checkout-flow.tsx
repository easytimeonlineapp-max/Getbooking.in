"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { FormEvent, useMemo, useState } from "react";
import {
  calculatePricePaise,
  defaultFacilities,
  formatRupees,
  getBookings,
  getFacilities,
  getProfile,
  saveBookings,
  saveProfile,
} from "../lib/local-data";

function to24Hour(value: string) {
  if (/^\d{2}:\d{2}$/.test(value)) return value;
  const match = value.match(/(\d+):(\d+)\s*(AM|PM)/i);
  if (!match) return "18:00";
  let hour = Number(match[1]);
  const minute = match[2] ?? "00";
  const suffix = (match[3] ?? "PM").toUpperCase();
  if (suffix === "PM" && hour !== 12) hour += 12;
  if (suffix === "AM" && hour === 12) hour = 0;
  return `${String(hour).padStart(2, "0")}:${minute}`;
}

export function CheckoutFlow() {
  const params = useSearchParams();
  const facilities = getFacilities();
  const requestedId = params.get("facility") ?? "velocity-turf-a";
  const fallback = defaultFacilities.find(
    (item) => item.id === "velocity-turf-a",
  )!;
  const matchedFacility = facilities.find(
    (item) => item.id === requestedId,
  ) ?? {
    ...fallback,
    id: requestedId,
  };
  const facility = {
    ...matchedFacility,
    venue: params.get("venue") ?? matchedFacility.venue,
  };
  const [date, setDate] = useState(
    params.get("date") ?? new Date().toISOString().slice(0, 10),
  );
  const [time, setTime] = useState(to24Hour(params.get("time") ?? "18:00"));
  const [sport, setSport] = useState(
    params.get("sport") ?? facility.sports[0] ?? "Sport",
  );
  const [step, setStep] = useState<
    "DETAILS" | "ACCOUNT" | "PAYMENT" | "SUCCESS"
  >("DETAILS");
  const existingProfile = getProfile();
  const [profile, setProfile] = useState(existingProfile);
  const [bookingId, setBookingId] = useState("");
  const pricePaise = useMemo(
    () => calculatePricePaise(facility, date, time),
    [facility, date, time],
  );
  const conflict = getBookings().some(
    (item) =>
      item.facilityId === facility.id &&
      item.date === date &&
      item.time === time &&
      item.status === "CONFIRMED",
  );

  function saveAccount(event: FormEvent) {
    event.preventDefault();
    saveProfile(profile);
    setStep("PAYMENT");
  }

  function confirm() {
    const latest = getBookings();
    if (
      latest.some(
        (item) =>
          item.facilityId === facility.id &&
          item.date === date &&
          item.time === time &&
          item.status === "CONFIRMED",
      )
    ) {
      setStep("DETAILS");
      return;
    }
    const id = `GB-${Math.random().toString(36).slice(2, 7).toUpperCase()}`;
    saveBookings([
      ...latest,
      {
        id,
        venue: facility.venue,
        facilityId: facility.id,
        facility: facility.name,
        sport,
        date,
        time,
        durationMinutes: facility.slotMinutes,
        amountPaise: pricePaise,
        customerName: profile.name,
        customerMobile: profile.mobile,
        source: "ONLINE",
        status: "CONFIRMED",
        paymentStatus: "PAID",
        createdAt: new Date().toISOString(),
      },
    ]);
    setBookingId(id);
    setStep("SUCCESS");
  }

  return (
    <main className="checkout-page">
      <header className="checkout-header">
        <Link className="brand" href="/">
          <span className="brand-mark">G</span>
          <span>Getbooking</span>
        </Link>
        <div className="checkout-steps">
          <span className={step === "DETAILS" ? "active" : ""}>1 Booking</span>
          <i />
          <span className={step === "ACCOUNT" ? "active" : ""}>
            2 Your details
          </span>
          <i />
          <span
            className={step === "PAYMENT" || step === "SUCCESS" ? "active" : ""}
          >
            3 Payment
          </span>
        </div>
        <Link href="/">× Close</Link>
      </header>
      <div className="checkout-shell">
        {step === "DETAILS" && (
          <section className="checkout-card">
            <p className="kicker">RESERVE YOUR GAME</p>
            <h1>Confirm your slot.</h1>
            <div className="checkout-fields">
              <label>
                DATE
                <input
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                />
              </label>
              <label>
                START TIME
                <input
                  type="time"
                  value={time}
                  onChange={(e) => setTime(e.target.value)}
                  step={facility.slotMinutes * 60}
                />
              </label>
              <label>
                SPORT
                <select
                  value={sport}
                  onChange={(e) => setSport(e.target.value)}
                >
                  {facility.sports.map((item) => (
                    <option key={item}>{item}</option>
                  ))}
                </select>
              </label>
              <label>
                DURATION
                <input readOnly value={`${facility.slotMinutes} minutes`} />
              </label>
            </div>
            {conflict && (
              <div className="conflict-note">
                This slot has just been booked. Please choose another time.
              </div>
            )}
            <button
              className="primary checkout-primary"
              disabled={conflict}
              onClick={() => setStep("ACCOUNT")}
            >
              Continue with this slot →
            </button>
          </section>
        )}
        {step === "ACCOUNT" && (
          <form className="checkout-card" onSubmit={saveAccount}>
            <button
              className="back-link"
              type="button"
              onClick={() => setStep("DETAILS")}
            >
              ← Back to slot
            </button>
            <p className="kicker">CREATE YOUR ACCOUNT</p>
            <h1>Where should we send your booking?</h1>
            <p className="checkout-copy">
              Your account is created during checkout. Next time, use your
              mobile number to access bookings.
            </p>
            <div className="checkout-fields one-column">
              <label>
                FULL NAME
                <input
                  required
                  value={profile.name}
                  onChange={(e) =>
                    setProfile({ ...profile, name: e.target.value })
                  }
                  placeholder="Your full name"
                />
              </label>
              <label>
                MOBILE NUMBER
                <input
                  required
                  value={profile.mobile}
                  onChange={(e) =>
                    setProfile({ ...profile, mobile: e.target.value })
                  }
                  placeholder="+91 98765 43210"
                />
              </label>
              <label>
                EMAIL ADDRESS
                <input
                  required
                  type="email"
                  value={profile.email}
                  onChange={(e) =>
                    setProfile({ ...profile, email: e.target.value })
                  }
                  placeholder="you@example.com"
                />
              </label>
            </div>
            <label className="terms">
              <input required type="checkbox" /> I agree to the booking and
              cancellation terms.
            </label>
            <button className="primary checkout-primary" type="submit">
              Create account & continue →
            </button>
          </form>
        )}
        {step === "PAYMENT" && (
          <section className="checkout-card">
            <button className="back-link" onClick={() => setStep("ACCOUNT")}>
              ← Edit details
            </button>
            <p className="kicker">SECURE CHECKOUT</p>
            <h1>Choose payment method.</h1>
            <label className="payment-choice">
              <input type="radio" name="payment" defaultChecked />
              <span>
                <strong>UPI</strong>
                <small>Google Pay, PhonePe, Paytm or any UPI app</small>
              </span>
            </label>
            <label className="payment-choice">
              <input type="radio" name="payment" />
              <span>
                <strong>Debit or credit card</strong>
                <small>Visa, Mastercard and RuPay</small>
              </span>
            </label>
            <div className="gateway-note">
              Payment provider connection is pending; this local confirmation
              does not charge money.
            </div>
            <button className="primary checkout-primary" onClick={confirm}>
              Pay {formatRupees(pricePaise + 4900)} & confirm →
            </button>
          </section>
        )}
        {step === "SUCCESS" && (
          <section className="checkout-card success-card">
            <span className="success-mark">✓</span>
            <p className="kicker">BOOKING CONFIRMED</p>
            <h1>You’re ready to play.</h1>
            <p>
              Confirmation has been created for{" "}
              <strong>{facility.venue}</strong>, {facility.name} on {date} at{" "}
              {time}.
            </p>
            <div className="booking-code">
              <small>BOOKING ID</small>
              <strong>{bookingId}</strong>
            </div>
            <div className="success-actions">
              <Link className="dark" href="/account">
                View my bookings
              </Link>
              <Link href="/">Back to home</Link>
            </div>
          </section>
        )}
        <aside className="checkout-summary">
          <p className="kicker">YOUR BOOKING</p>
          <div className="summary-visual">
            {facility.name.slice(0, 2).toUpperCase()}
          </div>
          <h2>{facility.venue}</h2>
          <p>
            {facility.name} · {sport}
          </p>
          <div>
            <span>
              {date} · {time}
            </span>
            <b>{facility.slotMinutes} min</b>
          </div>
          <div>
            <span>Slot price</span>
            <b>{formatRupees(pricePaise)}</b>
          </div>
          <div>
            <span>Platform fee</span>
            <b>₹49</b>
          </div>
          <div className="summary-total">
            <span>Total</span>
            <b>{formatRupees(pricePaise + 4900)}</b>
          </div>
          {facility.rules.some((rule) => rule.enabled) && (
            <small>Price includes applicable peak/weekend pricing.</small>
          )}
        </aside>
      </div>
    </main>
  );
}

