import { Metric, PortalShell } from "../../components/portal-shell";

const schedule = [
  {
    time: "06:00",
    name: "Walk-in · Harsh Patel",
    sport: "Box Cricket",
    state: "OFFLINE",
  },
  { time: "07:30", name: "Aarav Mehta", sport: "Box Cricket", state: "ONLINE" },
  {
    time: "09:00",
    name: "Corporate booking",
    sport: "Football",
    state: "ONLINE",
  },
  {
    time: "10:30",
    name: "Maintenance block",
    sport: "Turf A",
    state: "BLOCKED",
  },
];

export default function VendorPage() {
  return (
    <PortalShell
      role="VENUE PARTNER"
      title="Today at Velocity."
      subtitle="LIVE OPERATIONS · AHMEDABAD"
    >
      <div className="metric-grid">
        <Metric
          label="TODAY’S BOOKINGS"
          value="12"
          change="8 online · 4 offline"
        />
        <Metric
          label="TODAY’S REVENUE"
          value="₹14,850"
          change="+12% vs last Saturday"
        />
        <Metric
          label="OCCUPANCY"
          value="74%"
          change="6 slots still available"
        />
        <Metric
          label="NEXT SETTLEMENT"
          value="₹48,320"
          change="Expected Friday"
        />
      </div>
      <section className="dashboard-grid vendor-grid">
        <article className="panel schedule">
          <div className="panel-head">
            <div>
              <p className="kicker">TURF A</p>
              <h2>Today’s schedule</h2>
            </div>
            <button className="dark">+ Add offline booking</button>
          </div>
          {schedule.map((row) => (
            <div className="schedule-row" key={row.time}>
              <time>{row.time}</time>
              <span className="schedule-line" />
              <div>
                <strong>{row.name}</strong>
                <small>{row.sport}</small>
              </div>
              <span className={`status ${row.state.toLowerCase()}`}>
                {row.state}
              </span>
            </div>
          ))}
        </article>
        <article className="panel quick-actions">
          <div className="panel-head">
            <h2>Quick actions</h2>
          </div>
          <button>
            <b>＋</b>
            <span>
              <strong>Add booking</strong>
              <small>Phone, walk-in or WhatsApp</small>
            </span>
          </button>
          <button>
            <b>×</b>
            <span>
              <strong>Block a slot</strong>
              <small>Private event or maintenance</small>
            </span>
          </button>
          <button>
            <b>₹</b>
            <span>
              <strong>Change price</strong>
              <small>Create a dated override</small>
            </span>
          </button>
          <div className="occupancy">
            <span>
              <i style={{ width: "74%" }} />
            </span>
            <p>
              <strong>74% occupied</strong>
              <small>Target 80%</small>
            </p>
          </div>
        </article>
      </section>
    </PortalShell>
  );
}

