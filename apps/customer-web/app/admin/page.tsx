import { Metric, PortalShell } from "../../components/portal-shell";

const reviews = [
  ["Orbit Sports LLP", "Vendor KYC", "12 documents", "HIGH"],
  ["Northside Pickle", "Venue approval", "Ahmedabad", "NEW"],
  ["GB-A7M92", "Refund exception", "₹2,400", "REVIEW"],
  ["SET-2408-18", "Settlement approval", "₹62,580", "MFA"],
] as const;

export default function AdminPage() {
  return (
    <PortalShell
      role="PLATFORM ADMIN"
      title="Marketplace control."
      subtitle="OPERATIONS OVERVIEW"
      accent="navy"
      nav={[
        "Overview",
        "Vendor verification",
        "Venues",
        "Bookings",
        "Payments & refunds",
        "Settlements",
        "Audit logs",
      ]}
    >
      <div className="metric-grid">
        <Metric label="LIVE VENUES" value="128" change="6 pending approval" />
        <Metric
          label="BOOKINGS TODAY"
          value="486"
          change="₹6.42L gross value"
        />
        <Metric label="REFUNDS OPEN" value="09" change="3 need manual review" />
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
            <button className="link-button">Open full queue</button>
          </div>
          {reviews.map((item) => (
            <button className="review-row" key={item[0]}>
              <span className="review-icon">{item[0].slice(0, 2)}</span>
              <span>
                <strong>{item[0]}</strong>
                <small>
                  {item[1]} · {item[2]}
                </small>
              </span>
              <b className={`status ${item[3].toLowerCase()}`}>{item[3]}</b>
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
            <strong>3 delayed</strong>
          </div>
          <div>
            <span>Vendor KYC queue</span>
            <strong>12 open</strong>
          </div>
          <p className="security-note">
            Sensitive actions require MFA and an audit reason when production
            authentication is enabled.
          </p>
        </article>
      </section>
    </PortalShell>
  );
}

