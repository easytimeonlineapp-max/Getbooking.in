"use client";

import { FormEvent, useState } from "react";
import { Metric, PortalShell } from "./portal-shell";

const nav = [
  "Overview",
  "Calendar",
  "Offline booking",
  "Inventory & pricing",
  "Settlements",
] as const;
type Slot = {
  time: string;
  customer: string;
  sport: string;
  state: "ONLINE" | "OFFLINE" | "BLOCKED" | "AVAILABLE";
  price: number;
};
const initialSlots: Slot[] = [
  {
    time: "06:00",
    customer: "Harsh Patel",
    sport: "Box Cricket",
    state: "OFFLINE",
    price: 1200,
  },
  {
    time: "07:30",
    customer: "Aarav Mehta",
    sport: "Box Cricket",
    state: "ONLINE",
    price: 1200,
  },
  {
    time: "09:00",
    customer: "Corporate booking",
    sport: "Football",
    state: "ONLINE",
    price: 1800,
  },
  {
    time: "10:30",
    customer: "—",
    sport: "Box Cricket",
    state: "AVAILABLE",
    price: 1200,
  },
  {
    time: "12:00",
    customer: "Maintenance",
    sport: "Turf A",
    state: "BLOCKED",
    price: 1200,
  },
];

export function VendorPortal() {
  const [active, setActive] = useState<(typeof nav)[number]>("Overview");
  const [slots, setSlots] = useState(initialSlots);
  const [price, setPrice] = useState(1200);
  const [toast, setToast] = useState("");
  const notify = (message: string) => {
    setToast(message);
    setTimeout(() => setToast(""), 2600);
  };
  const booked = slots.filter(
    (s) => s.state === "ONLINE" || s.state === "OFFLINE",
  );

  function addOffline(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const time = String(data.get("time"));
    const customer = String(data.get("customer"));
    setSlots((current) =>
      current.map((slot) =>
        slot.time === time ? { ...slot, customer, state: "OFFLINE" } : slot,
      ),
    );
    setActive("Calendar");
    notify("Offline booking added to shared inventory.");
  }

  return (
    <PortalShell
      role="VENUE PARTNER"
      userName="Velocity Sports"
      title={active === "Overview" ? "Today at Velocity." : active}
      subtitle="LIVE OPERATIONS · AHMEDABAD"
      nav={nav}
      active={active}
      onNavigate={(item) => setActive(item as typeof active)}
    >
      {toast && <div className="toast">✓ {toast}</div>}
      {active === "Overview" && (
        <>
          <div className="metric-grid">
            <Metric
              label="TODAY’S BOOKINGS"
              value={String(booked.length).padStart(2, "0")}
              change={`${booked.filter((s) => s.state === "ONLINE").length} online · ${booked.filter((s) => s.state === "OFFLINE").length} offline`}
            />
            <Metric
              label="TODAY’S REVENUE"
              value={`₹${booked.reduce((s, x) => s + x.price, 0).toLocaleString("en-IN")}`}
              change="+12% vs last Saturday"
            />
            <Metric
              label="OCCUPANCY"
              value={`${Math.round((booked.length / slots.length) * 100)}%`}
              change="Shared live inventory"
            />
            <Metric
              label="NEXT SETTLEMENT"
              value="₹48,320"
              change="Expected Friday"
            />
          </div>
          <section className="dashboard-grid vendor-grid">
            <Schedule slots={slots} />
            <article className="panel quick-actions">
              <div className="panel-head">
                <h2>Quick actions</h2>
              </div>
              <button onClick={() => setActive("Offline booking")}>
                <b>＋</b>
                <span>
                  <strong>Add booking</strong>
                  <small>Phone, walk-in or WhatsApp</small>
                </span>
              </button>
              <button
                onClick={() => {
                  setSlots((current) =>
                    current.map((s) =>
                      s.state === "AVAILABLE"
                        ? { ...s, state: "BLOCKED", customer: "Private event" }
                        : s,
                    ),
                  );
                  notify("Available slot blocked.");
                }}
              >
                <b>×</b>
                <span>
                  <strong>Block next slot</strong>
                  <small>Private event or maintenance</small>
                </span>
              </button>
              <button onClick={() => setActive("Inventory & pricing")}>
                <b>₹</b>
                <span>
                  <strong>Change price</strong>
                  <small>Create a dated override</small>
                </span>
              </button>
            </article>
          </section>
        </>
      )}
      {active === "Calendar" && (
        <section className="panel table-panel">
          <div className="panel-head">
            <div>
              <p className="kicker">MONDAY · TURF A</p>
              <h2>Unified booking calendar</h2>
            </div>
            <button
              className="dark"
              onClick={() => setActive("Offline booking")}
            >
              + Add offline booking
            </button>
          </div>
          <Schedule
            slots={slots}
            full
            onToggle={(time) => {
              setSlots((current) =>
                current.map((s) =>
                  s.time === time && s.state === "AVAILABLE"
                    ? { ...s, state: "BLOCKED", customer: "Manual block" }
                    : s,
                ),
              );
              notify("Slot blocked across online and offline inventory.");
            }}
          />
        </section>
      )}
      {active === "Offline booking" && (
        <section className="form-layout">
          <form className="panel form-card" onSubmit={addOffline}>
            <p className="kicker">SHARED INVENTORY</p>
            <h2>Add an offline booking</h2>
            <p className="panel-copy">
              Phone and walk-in bookings immediately consume the same facility
              inventory as online bookings.
            </p>
            <label>
              CUSTOMER NAME
              <input name="customer" required placeholder="e.g. Rohan Shah" />
            </label>
            <label>
              MOBILE NUMBER
              <input required placeholder="+91 98765 43210" />
            </label>
            <label>
              FACILITY
              <select>
                <option>Turf A</option>
                <option>Turf B</option>
              </select>
            </label>
            <label>
              AVAILABLE TIME
              <select name="time">
                {slots
                  .filter((s) => s.state === "AVAILABLE")
                  .map((s) => (
                    <option key={s.time}>{s.time}</option>
                  ))}
              </select>
            </label>
            <label>
              PAYMENT STATUS
              <select>
                <option>Pay at venue</option>
                <option>Paid cash</option>
                <option>Paid UPI</option>
              </select>
            </label>
            <button className="dark" type="submit">
              Confirm offline booking
            </button>
          </form>
          <article className="panel">
            <p className="kicker">AVAILABILITY CHECK</p>
            <h2>
              {slots.filter((s) => s.state === "AVAILABLE").length} slots open
            </h2>
            <p className="panel-copy">
              The system rechecks availability when you submit. If an online
              customer confirms first, this booking will be rejected instead of
              double-booked.
            </p>
          </article>
        </section>
      )}
      {active === "Inventory & pricing" && (
        <section className="form-layout">
          <article className="panel">
            <p className="kicker">FACILITIES</p>
            <h2>Venue inventory</h2>
            <div className="facility-card">
              <span className="role-mark">TA</span>
              <div>
                <strong>Turf A</strong>
                <small>Box Cricket · Football</small>
              </div>
              <b className="status confirmed">ACTIVE</b>
            </div>
            <div className="facility-card">
              <span className="role-mark">BC</span>
              <div>
                <strong>Badminton Court</strong>
                <small>Badminton · Pickleball</small>
              </div>
              <b className="status confirmed">ACTIVE</b>
            </div>
            <button
              className="wide-action"
              onClick={() => notify("New facility draft created.")}
            >
              + Add facility
            </button>
          </article>
          <form
            className="panel form-card"
            onSubmit={(e) => {
              e.preventDefault();
              notify(`Price override saved at ₹${price}.`);
            }}
          >
            <p className="kicker">PRICING OVERRIDE</p>
            <h2>Update slot price</h2>
            <label>
              FACILITY
              <select>
                <option>Turf A</option>
                <option>Badminton Court</option>
              </select>
            </label>
            <label>
              SPORT
              <select>
                <option>Box Cricket</option>
                <option>Football</option>
              </select>
            </label>
            <label>
              PRICE IN ₹
              <input
                type="number"
                value={price}
                onChange={(e) => setPrice(Number(e.target.value))}
              />
            </label>
            <label>
              EFFECTIVE DATE
              <input type="date" defaultValue="2026-08-24" />
            </label>
            <button className="dark" type="submit">
              Save price override
            </button>
          </form>
        </section>
      )}
      {active === "Settlements" && (
        <section>
          <div className="metric-grid">
            <Metric
              label="AVAILABLE BALANCE"
              value="₹48,320"
              change="After fees and refunds"
            />
            <Metric
              label="NEXT PAYOUT"
              value="29 Aug"
              change="Bank account ending 4421"
            />
            <Metric
              label="LIFETIME PAID"
              value="₹8.42L"
              change="24 successful payouts"
            />
          </div>
          <article className="panel table-panel">
            <div className="panel-head">
              <div>
                <p className="kicker">PAYOUT HISTORY</p>
                <h2>Settlements</h2>
              </div>
              <button
                className="link-button"
                onClick={() => notify("Settlement report prepared.")}
              >
                Download report
              </button>
            </div>
            <div className="data-list">
              {[
                ["SET-2408-18", "23 Aug", "₹42,150", "PAID"],
                ["SET-1708-11", "16 Aug", "₹38,920", "PAID"],
                ["SET-1008-04", "09 Aug", "₹35,440", "PAID"],
              ].map((row) => (
                <div className="data-row compact-row" key={row[0]}>
                  <span>
                    <strong>{row[0]}</strong>
                    <small>Weekly settlement</small>
                  </span>
                  <span>
                    <small>SETTLED ON</small>
                    <strong>{row[1]}</strong>
                  </span>
                  <span>
                    <small>NET AMOUNT</small>
                    <strong>{row[2]}</strong>
                  </span>
                  <b className="status confirmed">{row[3]}</b>
                </div>
              ))}
            </div>
          </article>
        </section>
      )}
    </PortalShell>
  );
}

function Schedule({
  slots,
  full = false,
  onToggle,
}: {
  slots: Slot[];
  full?: boolean;
  onToggle?: (time: string) => void;
}) {
  return (
    <article className={full ? "" : "panel schedule"}>
      {!full && (
        <div className="panel-head">
          <div>
            <p className="kicker">TURF A</p>
            <h2>Today’s schedule</h2>
          </div>
        </div>
      )}
      {slots.map((row) => (
        <div className="schedule-row" key={row.time}>
          <time>{row.time}</time>
          <span className="schedule-line" />
          <div>
            <strong>{row.customer}</strong>
            <small>
              {row.sport} · ₹{row.price.toLocaleString("en-IN")}
            </small>
          </div>
          <span className={`status ${row.state.toLowerCase()}`}>
            {row.state}
          </span>
          {full && row.state === "AVAILABLE" && (
            <button
              className="link-button"
              onClick={() => onToggle?.(row.time)}
            >
              Block
            </button>
          )}
        </div>
      ))}
    </article>
  );
}

