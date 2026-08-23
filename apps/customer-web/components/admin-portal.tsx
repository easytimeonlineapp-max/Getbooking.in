"use client";

import { useState } from "react";
import { Metric, PortalShell } from "./portal-shell";

const nav = [
  "Overview",
  "Vendor approvals",
  "Bookings & refunds",
  "Settlements",
  "Audit log",
] as const;
type Approval = {
  name: string;
  type: string;
  city: string;
  status: "PENDING" | "APPROVED" | "REJECTED";
};
type Refund = {
  id: string;
  customer: string;
  venue: string;
  amount: number;
  status: "REVIEW" | "APPROVED" | "REJECTED";
};

export function AdminPortal() {
  const [active, setActive] = useState<(typeof nav)[number]>("Overview");
  const [approvals, setApprovals] = useState<Approval[]>([
    {
      name: "Orbit Sports LLP",
      type: "Vendor KYC",
      city: "Ahmedabad",
      status: "PENDING",
    },
    {
      name: "Northside Pickle",
      type: "Venue approval",
      city: "Ahmedabad",
      status: "PENDING",
    },
    {
      name: "Arena 47",
      type: "Facility update",
      city: "Surat",
      status: "PENDING",
    },
  ]);
  const [refunds, setRefunds] = useState<Refund[]>([
    {
      id: "GB-A7M92",
      customer: "Neel Shah",
      venue: "The Smash Club",
      amount: 2400,
      status: "REVIEW",
    },
    {
      id: "GB-P9K31",
      customer: "Ishita Patel",
      venue: "Velocity Sports",
      amount: 1200,
      status: "REVIEW",
    },
  ]);
  const [audits, setAudits] = useState([
    "Admin logged into prototype",
    "Settlement SET-2408-18 marked ready",
    "Vendor document uploaded by Orbit Sports",
  ]);
  const [toast, setToast] = useState("");
  const notify = (message: string) => {
    setToast(message);
    setTimeout(() => setToast(""), 2600);
  };
  const act = (message: string) => {
    setAudits((current) => [message, ...current]);
    notify(message);
  };

  return (
    <PortalShell
      role="PLATFORM ADMIN"
      userName="Nisha Admin"
      title={active === "Overview" ? "Marketplace control." : active}
      subtitle="OPERATIONS OVERVIEW · INDIA"
      nav={nav}
      active={active}
      onNavigate={(item) => setActive(item as typeof active)}
      accent="navy"
    >
      {toast && <div className="toast">✓ {toast}</div>}
      {active === "Overview" && (
        <>
          <div className="metric-grid">
            <Metric
              label="LIVE VENUES"
              value="128"
              change={`${approvals.filter((x) => x.status === "PENDING").length} pending approval`}
            />
            <Metric
              label="BOOKINGS TODAY"
              value="486"
              change="₹6.42L gross value"
            />
            <Metric
              label="REFUNDS OPEN"
              value={String(
                refunds.filter((x) => x.status === "REVIEW").length,
              ).padStart(2, "0")}
              change="Manual review queue"
            />
            <Metric
              label="SETTLEMENT QUEUE"
              value="₹8.7L"
              change="14 vendors · Friday"
            />
          </div>
          <section className="dashboard-grid admin-grid">
            <article className="panel review-queue">
              <div className="panel-head">
                <div>
                  <p className="kicker">ACTION REQUIRED</p>
                  <h2>Operations queue</h2>
                </div>
                <button
                  className="link-button"
                  onClick={() => setActive("Vendor approvals")}
                >
                  Open full queue
                </button>
              </div>
              {approvals
                .filter((x) => x.status === "PENDING")
                .slice(0, 3)
                .map((item) => (
                  <button
                    className="review-row"
                    key={item.name}
                    onClick={() => setActive("Vendor approvals")}
                  >
                    <span className="review-icon">{item.name.slice(0, 2)}</span>
                    <span>
                      <strong>{item.name}</strong>
                      <small>
                        {item.type} · {item.city}
                      </small>
                    </span>
                    <b className="status review">REVIEW</b>
                    <i>→</i>
                  </button>
                ))}
            </article>
            <article className="panel risk-panel">
              <p className="kicker">SYSTEM STATUS</p>
              <h2>Healthy, with attention needed.</h2>
              <div>
                <span>API & database</span>
                <strong className="good">Operational</strong>
              </div>
              <div>
                <span>Payment webhooks</span>
                <strong className="good">Operational</strong>
              </div>
              <div>
                <span>Refund reconciliation</span>
                <strong>
                  {refunds.filter((x) => x.status === "REVIEW").length} delayed
                </strong>
              </div>
              <div>
                <span>Vendor KYC queue</span>
                <strong>
                  {approvals.filter((x) => x.status === "PENDING").length} open
                </strong>
              </div>
              <p className="security-note">
                Sensitive production actions will require MFA, permission checks
                and a mandatory audit reason.
              </p>
            </article>
          </section>
        </>
      )}
      {active === "Vendor approvals" && (
        <section className="panel table-panel">
          <div className="panel-head">
            <div>
              <p className="kicker">KYC & LISTING REVIEW</p>
              <h2>Vendor approval queue</h2>
            </div>
            <span className="status review">
              {approvals.filter((x) => x.status === "PENDING").length} OPEN
            </span>
          </div>
          <div className="data-list">
            {approvals.map((item) => (
              <div className="data-row approval-row" key={item.name}>
                <span>
                  <strong>{item.name}</strong>
                  <small>{item.type}</small>
                </span>
                <span>
                  <small>CITY</small>
                  <strong>{item.city}</strong>
                </span>
                <span>
                  <small>DOCUMENTS</small>
                  <strong>Verified 6/6</strong>
                </span>
                <b className={`status ${item.status.toLowerCase()}`}>
                  {item.status}
                </b>
                {item.status === "PENDING" && (
                  <span className="row-actions">
                    <button
                      onClick={() => {
                        setApprovals((current) =>
                          current.map((x) =>
                            x.name === item.name
                              ? { ...x, status: "REJECTED" }
                              : x,
                          ),
                        );
                        act(`${item.name} rejected`);
                      }}
                    >
                      Reject
                    </button>
                    <button
                      className="dark"
                      onClick={() => {
                        setApprovals((current) =>
                          current.map((x) =>
                            x.name === item.name
                              ? { ...x, status: "APPROVED" }
                              : x,
                          ),
                        );
                        act(`${item.name} approved`);
                      }}
                    >
                      Approve
                    </button>
                  </span>
                )}
              </div>
            ))}
          </div>
        </section>
      )}
      {active === "Bookings & refunds" && (
        <section className="panel table-panel">
          <div className="panel-head">
            <div>
              <p className="kicker">EXCEPTION MANAGEMENT</p>
              <h2>Refund review queue</h2>
            </div>
          </div>
          <div className="data-list">
            {refunds.map((item) => (
              <div className="data-row approval-row" key={item.id}>
                <span>
                  <strong>
                    {item.id} · {item.customer}
                  </strong>
                  <small>{item.venue} · Customer cancellation</small>
                </span>
                <span>
                  <small>PAYMENT</small>
                  <strong>Captured · UPI</strong>
                </span>
                <span>
                  <small>REFUND</small>
                  <strong>₹{item.amount.toLocaleString("en-IN")}</strong>
                </span>
                <b className={`status ${item.status.toLowerCase()}`}>
                  {item.status}
                </b>
                {item.status === "REVIEW" && (
                  <span className="row-actions">
                    <button
                      onClick={() => {
                        setRefunds((current) =>
                          current.map((x) =>
                            x.id === item.id ? { ...x, status: "REJECTED" } : x,
                          ),
                        );
                        act(`Refund ${item.id} rejected`);
                      }}
                    >
                      Reject
                    </button>
                    <button
                      className="dark"
                      onClick={() => {
                        setRefunds((current) =>
                          current.map((x) =>
                            x.id === item.id ? { ...x, status: "APPROVED" } : x,
                          ),
                        );
                        act(`Refund ${item.id} approved`);
                      }}
                    >
                      Approve refund
                    </button>
                  </span>
                )}
              </div>
            ))}
          </div>
        </section>
      )}
      {active === "Settlements" && (
        <section>
          <div className="metric-grid">
            <Metric
              label="READY TO SETTLE"
              value="₹8.7L"
              change="14 vendor accounts"
            />
            <Metric
              label="ON HOLD"
              value="₹42,800"
              change="2 compliance holds"
            />
            <Metric
              label="PAID THIS MONTH"
              value="₹31.4L"
              change="98 successful payouts"
            />
          </div>
          <article className="panel table-panel">
            <div className="panel-head">
              <div>
                <p className="kicker">VENDOR PAYOUTS</p>
                <h2>Settlement batch</h2>
              </div>
              <button
                className="dark"
                onClick={() => act("Settlement batch approved for payout")}
              >
                Approve batch · MFA →
              </button>
            </div>
            <div className="data-list">
              {[
                ["Velocity Sports", "₹48,320", "READY"],
                ["The Smash Club", "₹31,650", "READY"],
                ["Orbit Sports LLP", "₹42,800", "ON HOLD"],
              ].map((row) => (
                <div className="data-row compact-row" key={row[0]}>
                  <span>
                    <strong>{row[0]}</strong>
                    <small>Bank account verified</small>
                  </span>
                  <span>
                    <small>NET PAYABLE</small>
                    <strong>{row[1]}</strong>
                  </span>
                  <span>
                    <small>PERIOD</small>
                    <strong>17–23 Aug</strong>
                  </span>
                  <b
                    className={`status ${row[2] === "READY" ? "confirmed" : "review"}`}
                  >
                    {row[2]}
                  </b>
                </div>
              ))}
            </div>
          </article>
        </section>
      )}
      {active === "Audit log" && (
        <section className="panel table-panel">
          <div className="panel-head">
            <div>
              <p className="kicker">IMMUTABLE ACTIVITY</p>
              <h2>Administrative audit trail</h2>
            </div>
            <button
              className="link-button"
              onClick={() => notify("Audit CSV export prepared.")}
            >
              Export CSV
            </button>
          </div>
          <div className="data-list">
            {audits.map((item, index) => (
              <div className="data-row compact-row" key={`${item}-${index}`}>
                <span>
                  <strong>{item}</strong>
                  <small>Performed by Nisha Admin</small>
                </span>
                <span>
                  <small>TIME</small>
                  <strong>
                    {index === 0 ? "Just now" : `${index * 12} min ago`}
                  </strong>
                </span>
                <span>
                  <small>IP ADDRESS</small>
                  <strong>10.20.4.18</strong>
                </span>
                <b className="status confirmed">RECORDED</b>
              </div>
            ))}
          </div>
        </section>
      )}
    </PortalShell>
  );
}

