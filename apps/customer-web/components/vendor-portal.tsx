"use client";

import { FormEvent, useEffect, useState } from "react";
import {
  Facility,
  PricingRule,
  getBookings,
  getFacilities,
  saveBookings,
  saveFacilities,
} from "../lib/local-data";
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
  const [facilities, setFacilities] = useState<Facility[]>(getFacilities);
  const [selectedFacilityId, setSelectedFacilityId] =
    useState("velocity-turf-a");
  const [showFacilityForm, setShowFacilityForm] = useState(false);
  const [toast, setToast] = useState("");
  const notify = (message: string) => {
    setToast(message);
    setTimeout(() => setToast(""), 2600);
  };
  const booked = slots.filter(
    (s) => s.state === "ONLINE" || s.state === "OFFLINE",
  );
  useEffect(() => setFacilities(getFacilities()), []);

  function persistFacilities(next: Facility[], message: string) {
    setFacilities(next);
    saveFacilities(next);
    notify(message);
  }

  function addFacility(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const name = String(data.get("name"));
    const slotMinutes = Number(data.get("slotMinutes")) as 15 | 30 | 60;
    const next: Facility = {
      id: `facility-${Date.now()}`,
      venue: "Velocity Sports Arena",
      name,
      sports: String(data.get("sports"))
        .split(",")
        .map((item) => item.trim())
        .filter(Boolean),
      slotMinutes,
      basePricePaise: Number(data.get("basePrice")) * 100,
      rules: [],
      active: true,
    };
    persistFacilities(
      [...facilities, next],
      `${name} added with ${slotMinutes}-minute slots.`,
    );
    setSelectedFacilityId(next.id);
    setPrice(next.basePricePaise / 100);
    setShowFacilityForm(false);
    event.currentTarget.reset();
  }

  function savePricing(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const kind = String(data.get("ruleKind")) as "TIME" | "WEEKEND";
    const adjustmentPercent = Number(data.get("adjustment"));
    const rule: PricingRule = {
      id: `rule-${Date.now()}`,
      name: kind === "WEEKEND" ? "Saturday & Sunday" : "Peak time",
      kind,
      adjustmentPercent,
      enabled: true,
      ...(kind === "TIME"
        ? {
            startTime: String(data.get("startTime")),
            endTime: String(data.get("endTime")),
          }
        : {}),
    };
    const next = facilities.map((facility) =>
      facility.id !== selectedFacilityId
        ? facility
        : {
            ...facility,
            basePricePaise: price * 100,
            rules: [...facility.rules, rule],
          },
    );
    persistFacilities(next, "Base price and demand pricing rule saved.");
  }

  function addOffline(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const time = String(data.get("time"));
    const customer = String(data.get("customer"));
    const facility =
      facilities.find((item) => item.id === String(data.get("facility"))) ??
      facilities[0];
    setSlots((current) =>
      current.map((slot) =>
        slot.time === time ? { ...slot, customer, state: "OFFLINE" } : slot,
      ),
    );
    if (facility) {
      saveBookings([
        ...getBookings(),
        {
          id: `GB-OFF-${Date.now().toString().slice(-5)}`,
          venue: facility.venue,
          facilityId: facility.id,
          facility: facility.name,
          sport: facility.sports[0] ?? "Sport",
          date: String(data.get("date")),
          time,
          durationMinutes: facility.slotMinutes,
          amountPaise: facility.basePricePaise,
          customerName: customer,
          customerMobile: String(data.get("mobile")),
          source: "OFFLINE",
          status: "CONFIRMED",
          paymentStatus:
            String(data.get("payment")) === "Pay at venue"
              ? "PAY_AT_VENUE"
              : "PAID",
          createdAt: new Date().toISOString(),
        },
      ]);
    }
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
              <input name="mobile" required placeholder="+91 98765 43210" />
            </label>
            <label>
              FACILITY
              <select name="facility">
                {facilities.map((item) => (
                  <option value={item.id} key={item.id}>
                    {item.name} · {item.slotMinutes} min
                  </option>
                ))}
              </select>
            </label>
            <label>
              BOOKING DATE
              <input
                name="date"
                type="date"
                required
                defaultValue={new Date().toISOString().slice(0, 10)}
              />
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
              <select name="payment">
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
        <section>
          <div className="form-layout">
            <article className="panel">
              <p className="kicker">FACILITIES</p>
              <h2>Venue inventory</h2>
              {facilities.map((facility) => (
                <button
                  className={`facility-card facility-select ${selectedFacilityId === facility.id ? "selected" : ""}`}
                  key={facility.id}
                  onClick={() => {
                    setSelectedFacilityId(facility.id);
                    setPrice(facility.basePricePaise / 100);
                  }}
                >
                  <span className="role-mark">
                    {facility.name.slice(0, 2).toUpperCase()}
                  </span>
                  <div>
                    <strong>{facility.name}</strong>
                    <small>
                      {facility.sports.join(" · ")} · {facility.slotMinutes} min
                    </small>
                  </div>
                  <b className="status confirmed">ACTIVE</b>
                </button>
              ))}
              <button
                className="wide-action"
                onClick={() => setShowFacilityForm((value) => !value)}
              >
                + Add facility
              </button>
            </article>
            <form className="panel form-card" onSubmit={savePricing}>
              <p className="kicker">DYNAMIC PRICING</p>
              <h2>Price by demand</h2>
              <label>
                FACILITY
                <select
                  value={selectedFacilityId}
                  onChange={(e) => {
                    setSelectedFacilityId(e.target.value);
                    const selected = facilities.find(
                      (item) => item.id === e.target.value,
                    );
                    if (selected) setPrice(selected.basePricePaise / 100);
                  }}
                >
                  {facilities.map((item) => (
                    <option value={item.id} key={item.id}>
                      {item.name}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                BASE PRICE PER SLOT IN ₹
                <input
                  type="number"
                  value={price}
                  onChange={(e) => setPrice(Number(e.target.value))}
                />
              </label>
              <label>
                PRICING RULE
                <select name="ruleKind">
                  <option value="TIME">Peak time</option>
                  <option value="WEEKEND">Saturday & Sunday</option>
                </select>
              </label>
              <div className="inline-fields">
                <label>
                  FROM
                  <input name="startTime" type="time" defaultValue="18:00" />
                </label>
                <label>
                  TO
                  <input name="endTime" type="time" defaultValue="23:00" />
                </label>
              </div>
              <label>
                PRICE INCREASE %
                <input
                  name="adjustment"
                  type="number"
                  min="0"
                  max="200"
                  defaultValue="20"
                />
              </label>
              <button className="dark" type="submit">
                Save pricing rule
              </button>
              <div className="rule-list">
                {facilities
                  .find((item) => item.id === selectedFacilityId)
                  ?.rules.map((rule) => (
                    <div key={rule.id}>
                      <span>
                        <strong>{rule.name}</strong>
                        <small>
                          {rule.kind === "TIME"
                            ? `${rule.startTime}–${rule.endTime}`
                            : "All day Saturday & Sunday"}
                        </small>
                      </span>
                      <b>+{rule.adjustmentPercent}%</b>
                    </div>
                  ))}
              </div>
            </form>
          </div>
          {showFacilityForm && (
            <form
              className="panel form-card add-facility-form"
              onSubmit={addFacility}
            >
              <div className="panel-head">
                <div>
                  <p className="kicker">NEW INVENTORY</p>
                  <h2>Add facility</h2>
                </div>
                <button
                  type="button"
                  className="link-button"
                  onClick={() => setShowFacilityForm(false)}
                >
                  Close
                </button>
              </div>
              <div className="facility-form-grid">
                <label>
                  FACILITY NAME
                  <input name="name" required placeholder="e.g. Turf B" />
                </label>
                <label>
                  SUPPORTED SPORTS
                  <input
                    name="sports"
                    required
                    placeholder="Box Cricket, Football"
                  />
                </label>
                <label>
                  SLOT DURATION
                  <select name="slotMinutes">
                    <option value="15">15 minutes</option>
                    <option value="30">30 minutes</option>
                    <option value="60">60 minutes / hourly</option>
                  </select>
                </label>
                <label>
                  BASE PRICE PER SLOT ₹
                  <input
                    name="basePrice"
                    type="number"
                    min="1"
                    required
                    defaultValue="1200"
                  />
                </label>
              </div>
              <button className="dark" type="submit">
                Add facility & generate inventory
              </button>
            </form>
          )}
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

