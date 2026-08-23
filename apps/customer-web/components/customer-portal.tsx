"use client";

import { useEffect, useState } from "react";
import {
  getBookings,
  getProfile,
  saveBookings,
  saveProfile,
} from "../lib/local-data";
import { Metric, PortalShell } from "./portal-shell";

const nav = [
  "Overview",
  "Find & book",
  "My bookings",
  "Payments",
  "Profile",
] as const;
const venues = [
  {
    name: "Velocity Sports Arena",
    sport: "Box Cricket",
    area: "Bodakdev",
    price: 1200,
    rating: "4.8",
    slots: ["6:00 PM", "7:30 PM", "9:00 PM"],
  },
  {
    name: "The Smash Club",
    sport: "Badminton",
    area: "Thaltej",
    price: 650,
    rating: "4.7",
    slots: ["5:30 PM", "7:00 PM", "8:30 PM"],
  },
  {
    name: "Kickoff Ground",
    sport: "Football",
    area: "Sindhu Bhavan",
    price: 1500,
    rating: "4.9",
    slots: ["6:30 PM", "8:00 PM", "10:00 PM"],
  },
] as const;

type Booking = {
  id: string;
  venue: string;
  sport: string;
  slot: string;
  amount: number;
  status: "CONFIRMED" | "CANCELLED";
};

export function CustomerPortal() {
  const [active, setActive] = useState<(typeof nav)[number]>("Overview");
  const [bookings, setBookings] = useState<Booking[]>([]);
  useEffect(() => {
    setBookings(
      getBookings().map((item) => ({
        id: item.id,
        venue: item.venue,
        sport: item.sport,
        slot: `${item.date} · ${item.time}`,
        amount: item.amountPaise / 100,
        status: item.status,
      })),
    );
  }, []);
  const [selected, setSelected] = useState<{
    venue: (typeof venues)[number];
    slot: string;
  } | null>(null);
  const [toast, setToast] = useState("");
  const notify = (message: string) => {
    setToast(message);
    setTimeout(() => setToast(""), 2600);
  };

  function confirmBooking() {
    if (!selected) return;
    const id = `GB-${Math.random().toString(36).slice(2, 7).toUpperCase()}`;
    const nextBooking: Booking = {
      id,
      venue: selected.venue.name,
      sport: selected.venue.sport,
      slot: `Tomorrow · ${selected.slot}`,
      amount: selected.venue.price,
      status: "CONFIRMED",
    };
    setBookings((current) => [...current, nextBooking]);
    const profile = getProfile();
    saveBookings([
      ...getBookings(),
      {
        id,
        venue: selected.venue.name,
        facilityId: "velocity-turf-a",
        facility: "Turf A",
        sport: selected.venue.sport,
        date: new Date(Date.now() + 86400000).toISOString().slice(0, 10),
        time: selected.slot,
        durationMinutes: 60,
        amountPaise: selected.venue.price * 100,
        customerName: profile.name || "Customer",
        customerMobile: profile.mobile,
        source: "ONLINE",
        status: "CONFIRMED",
        paymentStatus: "PAID",
        createdAt: new Date().toISOString(),
      },
    ]);
    setSelected(null);
    setActive("My bookings");
    notify("Booking confirmed successfully.");
  }

  return (
    <PortalShell
      role="CUSTOMER"
      userName="Aarav Mehta"
      title={active === "Overview" ? "Good evening, Aarav." : active}
      subtitle="CUSTOMER WORKSPACE · AHMEDABAD"
      nav={nav}
      active={active}
      onNavigate={(item) => setActive(item as typeof active)}
    >
      {toast && <div className="toast">✓ {toast}</div>}
      {active === "Overview" && (
        <>
          <div className="metric-grid">
            <Metric
              label="UPCOMING GAMES"
              value={String(
                bookings.filter((b) => b.status === "CONFIRMED").length,
              ).padStart(2, "0")}
              change="Confirmed bookings"
            />
            <Metric
              label="TOTAL SPENT"
              value={`₹${bookings.reduce((sum, b) => sum + (b.status === "CONFIRMED" ? b.amount : 0), 0).toLocaleString("en-IN")}`}
              change="Successful payments"
            />
            <Metric
              label="SAVED VENUES"
              value="06"
              change="2 with slots today"
            />
          </div>
          <section className="dashboard-grid">
            <article className="panel featured-booking">
              <div className="panel-head">
                <div>
                  <p className="kicker">NEXT BOOKING</p>
                  <h2>
                    {bookings.find((b) => b.status === "CONFIRMED")?.venue ??
                      "No upcoming game"}
                  </h2>
                </div>
                <span className="status confirmed">CONFIRMED</span>
              </div>
              <div className="booking-detail">
                <div>
                  <small>SPORT</small>
                  <strong>Box Cricket</strong>
                </div>
                <div>
                  <small>DATE & TIME</small>
                  <strong>Today · 7:30 PM</strong>
                </div>
                <div>
                  <small>FACILITY</small>
                  <strong>Turf A</strong>
                </div>
                <div>
                  <small>BOOKING ID</small>
                  <strong>GB-A8K21</strong>
                </div>
              </div>
              <div className="panel-actions">
                <button
                  onClick={() => notify("Directions would open in Maps.")}
                >
                  Get directions
                </button>
                <button
                  className="dark"
                  onClick={() => setActive("My bookings")}
                >
                  View bookings →
                </button>
              </div>
            </article>
            <article className="panel">
              <div className="panel-head">
                <h2>Quick start</h2>
              </div>
              <p className="panel-copy">
                Find live availability and complete a realistic booking journey.
              </p>
              <button
                className="wide-action"
                onClick={() => setActive("Find & book")}
              >
                Find a venue →
              </button>
            </article>
          </section>
        </>
      )}
      {active === "Find & book" && (
        <section>
          <div className="filter-bar">
            <label>
              LOCATION
              <input defaultValue="Ahmedabad" />
            </label>
            <label>
              SPORT
              <select defaultValue="All sports">
                <option>All sports</option>
                <option>Box Cricket</option>
                <option>Football</option>
                <option>Badminton</option>
              </select>
            </label>
            <label>
              DATE
              <input type="date" defaultValue="2026-08-24" />
            </label>
            <button className="dark">Search availability</button>
          </div>
          <div className="result-grid">
            {venues.map((venue) => (
              <article className="result-card" key={venue.name}>
                <div className="result-art">
                  <span>{venue.sport.slice(0, 2).toUpperCase()}</span>
                  <b>★ {venue.rating}</b>
                </div>
                <div>
                  <p className="kicker">{venue.area}</p>
                  <h3>{venue.name}</h3>
                  <small>{venue.sport} · Parking · Changing room</small>
                  <div className="slot-picker">
                    {venue.slots.map((slot) => (
                      <button
                        key={slot}
                        onClick={() => setSelected({ venue, slot })}
                      >
                        {slot}
                      </button>
                    ))}
                  </div>
                  <footer>
                    <strong>
                      ₹{venue.price.toLocaleString("en-IN")} / hour
                    </strong>
                    <span>Verified venue</span>
                  </footer>
                </div>
              </article>
            ))}
          </div>
        </section>
      )}
      {active === "My bookings" && (
        <section className="panel table-panel">
          <div className="panel-head">
            <div>
              <p className="kicker">BOOKING HISTORY</p>
              <h2>Your games</h2>
            </div>
            <button className="dark" onClick={() => setActive("Find & book")}>
              + New booking
            </button>
          </div>
          <div className="data-list">
            {bookings.map((booking) => (
              <div className="data-row" key={booking.id}>
                <span>
                  <strong>{booking.venue}</strong>
                  <small>
                    {booking.sport} · {booking.slot}
                  </small>
                </span>
                <span>
                  <small>BOOKING ID</small>
                  <strong>{booking.id}</strong>
                </span>
                <span>
                  <small>AMOUNT</small>
                  <strong>₹{booking.amount.toLocaleString("en-IN")}</strong>
                </span>
                <b className={`status ${booking.status.toLowerCase()}`}>
                  {booking.status}
                </b>
                {booking.status === "CONFIRMED" && (
                  <button
                    className="link-button"
                    onClick={() => {
                      setBookings((current) => {
                        const next = current.map((b) =>
                          b.id === booking.id
                            ? { ...b, status: "CANCELLED" }
                            : b,
                        );
                        saveBookings(
                          getBookings().map((item) =>
                            item.id === booking.id
                              ? {
                                  ...item,
                                  status: "CANCELLED",
                                  paymentStatus: "REFUND_PENDING",
                                }
                              : item,
                          ),
                        );
                        return next as Booking[];
                      });
                      notify("Booking cancelled; refund initiated.");
                    }}
                  >
                    Cancel
                  </button>
                )}
              </div>
            ))}
          </div>
        </section>
      )}
      {active === "Payments" && (
        <section className="panel table-panel">
          <div className="panel-head">
            <div>
              <p className="kicker">PAYMENTS & REFUNDS</p>
              <h2>Transaction history</h2>
            </div>
          </div>
          <div className="data-list">
            {bookings.map((booking) => (
              <div className="data-row compact-row" key={booking.id}>
                <span>
                  <strong>{booking.id}</strong>
                  <small>{booking.venue}</small>
                </span>
                <span>
                  <small>METHOD</small>
                  <strong>UPI</strong>
                </span>
                <span>
                  <small>AMOUNT</small>
                  <strong>₹{booking.amount.toLocaleString("en-IN")}</strong>
                </span>
                <b
                  className={`status ${booking.status === "CANCELLED" ? "review" : "confirmed"}`}
                >
                  {booking.status === "CANCELLED" ? "REFUND PENDING" : "PAID"}
                </b>
              </div>
            ))}
          </div>
        </section>
      )}
      {active === "Profile" && (
        <section className="form-layout">
          <form
            className="panel form-card"
            onSubmit={(e) => {
              e.preventDefault();
              const data = new FormData(e.currentTarget);
              saveProfile({
                name: String(data.get("name")),
                mobile: String(data.get("mobile")),
                email: String(data.get("email")),
              });
              notify("Profile changes saved.");
            }}
          >
            <p className="kicker">PERSONAL DETAILS</p>
            <h2>Your profile</h2>
            <label>
              FULL NAME
              <input
                name="name"
                defaultValue={getProfile().name || "Aarav Mehta"}
              />
            </label>
            <label>
              MOBILE NUMBER
              <input
                name="mobile"
                defaultValue={getProfile().mobile || "+91 98765 43210"}
              />
            </label>
            <label>
              EMAIL
              <input
                name="email"
                type="email"
                defaultValue={getProfile().email || "aarav@example.com"}
              />
            </label>
            <label>
              HOME CITY
              <select defaultValue="Ahmedabad">
                <option>Ahmedabad</option>
                <option>Surat</option>
                <option>Vadodara</option>
              </select>
            </label>
            <button className="dark" type="submit">
              Save changes
            </button>
          </form>
          <article className="panel">
            <p className="kicker">PREFERENCES</p>
            <h2>Favourite sports</h2>
            <div className="choice-list">
              <button className="selected">Box Cricket ✓</button>
              <button>Football</button>
              <button className="selected">Badminton ✓</button>
              <button>Pickleball</button>
            </div>
          </article>
        </section>
      )}
      {selected && (
        <div className="modal-backdrop">
          <div className="booking-modal">
            <button className="modal-close" onClick={() => setSelected(null)}>
              ×
            </button>
            <p className="kicker">10-MINUTE SLOT HOLD</p>
            <h2>Complete your booking</h2>
            <div className="summary-box">
              <strong>{selected.venue.name}</strong>
              <span>
                {selected.venue.sport} · Tomorrow · {selected.slot}
              </span>
            </div>
            <div className="price-line">
              <span>Facility charge</span>
              <b>₹{selected.venue.price.toLocaleString("en-IN")}</b>
            </div>
            <div className="price-line">
              <span>Platform fee</span>
              <b>₹49</b>
            </div>
            <div className="price-line total">
              <span>Total payable</span>
              <b>₹{(selected.venue.price + 49).toLocaleString("en-IN")}</b>
            </div>
            <label className="pay-option">
              <input type="radio" defaultChecked /> UPI / Debit or credit card
            </label>
            <button className="primary modal-primary" onClick={confirmBooking}>
              Pay & confirm booking →
            </button>
            <small>Payment gateway connection is pending.</small>
          </div>
        </div>
      )}
    </PortalShell>
  );
}

