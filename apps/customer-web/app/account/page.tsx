import { Metric, PortalShell } from "../../components/portal-shell";

export default function CustomerAccountPage() {
  return (
    <PortalShell
      role="CUSTOMER"
      title="Good evening, Aarav."
      subtitle="SATURDAY, 23 AUGUST"
    >
      <div className="metric-grid">
        <Metric label="UPCOMING GAMES" value="02" change="Next game today" />
        <Metric label="TOTAL BOOKINGS" value="18" change="Across 7 venues" />
        <Metric label="SAVED VENUES" value="06" change="2 with slots today" />
      </div>
      <section className="dashboard-grid">
        <article className="panel featured-booking">
          <div className="panel-head">
            <div>
              <p className="kicker">NEXT BOOKING</p>
              <h2>Velocity Sports Arena</h2>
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
            <button>Get directions</button>
            <button className="dark">View booking →</button>
          </div>
        </article>
        <article className="panel">
          <div className="panel-head">
            <h2>Recent activity</h2>
            <button className="link-button">View all</button>
          </div>
          <ul className="activity">
            <li>
              <b>✓</b>
              <span>
                <strong>Payment verified</strong>
                <small>₹1,200 · Velocity Sports Arena</small>
              </span>
              <time>Today</time>
            </li>
            <li>
              <b>↺</b>
              <span>
                <strong>Refund processed</strong>
                <small>₹650 · The Smash Club</small>
              </span>
              <time>18 Aug</time>
            </li>
            <li>
              <b>★</b>
              <span>
                <strong>Review submitted</strong>
                <small>Kickoff Ground · 5 stars</small>
              </span>
              <time>12 Aug</time>
            </li>
          </ul>
        </article>
      </section>
    </PortalShell>
  );
}

