"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

const sports = [
  { name: "Box Cricket", mark: "CR", tone: "lime" },
  { name: "Football", mark: "FB", tone: "blue" },
  { name: "Badminton", mark: "BD", tone: "coral" },
  { name: "Pickleball", mark: "PB", tone: "amber" },
  { name: "Table Tennis", mark: "TT", tone: "violet" },
];

const venues = [
  {
    name: "Velocity Sports Arena",
    place: "Bodakdev · 2.4 km",
    rating: "4.8",
    price: "₹1,200",
    slots: ["6:00 PM", "7:30 PM", "9:00 PM"],
    tone: "turf",
    facilityId: "velocity-turf-a",
  },
  {
    name: "The Smash Club",
    place: "Thaltej · 3.1 km",
    rating: "4.7",
    price: "₹650",
    slots: ["5:30 PM", "7:00 PM", "8:30 PM"],
    tone: "court",
    facilityId: "velocity-court-1",
  },
  {
    name: "Kickoff Ground",
    place: "Sindhu Bhavan · 4.6 km",
    rating: "4.9",
    price: "₹1,500",
    slots: ["6:30 PM", "8:00 PM", "10:00 PM"],
    tone: "night",
    facilityId: "kickoff-ground",
  },
];

export default function HomePage() {
  const router = useRouter();
  const [sport, setSport] = useState("Box Cricket");
  const [searched, setSearched] = useState(false);
  const today = useMemo(() => new Date().toISOString().slice(0, 10), []);

  return (
    <main>
      <header className="nav shell">
        <a className="brand" href="#top" aria-label="Getbooking home">
          <span className="brand-mark">G</span>
          <span>Getbooking</span>
        </a>
        <nav aria-label="Main navigation">
          <a href="#venues">Explore</a>
          <a href="#how">How it works</a>
          <a href="#venues">Venues</a>
        </nav>
        <Link className="login" href="/login">
          Log in
        </Link>
      </header>

      <section className="hero" id="top">
        <div className="hero-glow one" />
        <div className="hero-glow two" />
        <div className="shell hero-inner">
          <div className="eyebrow">
            <span /> LIVE SPORTS AVAILABILITY
          </div>
          <h1>
            Your game.
            <br />
            <em>Your time.</em> Book it.
          </h1>
          <p className="hero-copy">
            Find genuine availability at the best sports venues near you—then
            reserve your slot in seconds.
          </p>

          <form
            className="search-card"
            onSubmit={(event) => {
              event.preventDefault();
              setSearched(true);
              document
                .querySelector("#venues")
                ?.scrollIntoView({ behavior: "smooth" });
            }}
          >
            <label>
              <small>LOCATION</small>
              <span className="field-icon">⌖</span>
              <input aria-label="Location" defaultValue="Ahmedabad" />
            </label>
            <label>
              <small>SPORT</small>
              <span className="field-icon">◉</span>
              <select
                aria-label="Sport"
                value={sport}
                onChange={(event) => setSport(event.target.value)}
              >
                {sports.map((item) => (
                  <option key={item.name}>{item.name}</option>
                ))}
              </select>
            </label>
            <label>
              <small>DATE</small>
              <span className="field-icon">□</span>
              <input aria-label="Date" type="date" defaultValue={today} />
            </label>
            <label>
              <small>START TIME</small>
              <span className="field-icon">◷</span>
              <input aria-label="Start time" type="time" defaultValue="18:00" />
            </label>
            <button className="primary" type="submit">
              Find venues <span>→</span>
            </button>
          </form>

          <div className="trust-row">
            <div className="avatars">
              <span>A</span>
              <span>R</span>
              <span>K</span>
            </div>
            <p>
              <strong>4,000+ players</strong>
              <br />
              booked their game this week
            </p>
            <div className="trust-separator" />
            <p className="stars">
              ★★★★★ <strong>4.8</strong>
              <br />
              <span>average venue rating</span>
            </p>
          </div>
        </div>
      </section>

      <section className="sports shell" aria-labelledby="popular-heading">
        <div className="section-head">
          <div>
            <p className="kicker">PLAY YOUR WAY</p>
            <h2 id="popular-heading">Popular sports</h2>
          </div>
          <a href="#venues">View all sports →</a>
        </div>
        <div className="sport-grid">
          {sports.map((item) => (
            <button
              className={`sport-card ${item.tone} ${sport === item.name ? "active" : ""}`}
              key={item.name}
              onClick={() => setSport(item.name)}
            >
              <span>{item.mark}</span>
              <strong>{item.name}</strong>
              <small>Explore venues →</small>
            </button>
          ))}
        </div>
      </section>

      <section className="venues" id="venues">
        <div className="shell">
          <div className="section-head">
            <div>
              <p className="kicker">AVAILABLE NEAR YOU</p>
              <h2>
                {searched ? `${sport} slots for you` : "Ready when you are"}
              </h2>
              <p className="muted">
                Real-time slots for today around Ahmedabad
              </p>
            </div>
            <button className="secondary">
              Map view <span>⌖</span>
            </button>
          </div>
          <div className="venue-grid">
            {venues.map((venue, index) => (
              <article className="venue-card" key={venue.name}>
                <div className={`venue-art ${venue.tone}`}>
                  <span className="verified">✓ VERIFIED</span>
                  <button
                    aria-label={`Favourite ${venue.name}`}
                    className="heart"
                  >
                    ♡
                  </button>
                  <div className="art-lines">
                    <i />
                    <i />
                    <i />
                  </div>
                  <strong>0{index + 1}</strong>
                </div>
                <div className="venue-body">
                  <div className="venue-title">
                    <div>
                      <h3>{venue.name}</h3>
                      <p>⌖ {venue.place}</p>
                    </div>
                    <span className="rating">★ {venue.rating}</span>
                  </div>
                  <div className="chips">
                    <span>{sport}</span>
                    <span>Parking</span>
                    <span>Changing room</span>
                  </div>
                  <div className="slot-label">NEXT AVAILABLE</div>
                  <div className="slots">
                    {venue.slots.map((slot) => (
                      <button
                        key={slot}
                        onClick={() =>
                          router.push(
                            `/checkout?facility=${venue.facilityId}&venue=${encodeURIComponent(venue.name)}&sport=${encodeURIComponent(sport)}&date=${today}&time=${encodeURIComponent(slot)}`,
                          )
                        }
                      >
                        {slot}
                      </button>
                    ))}
                  </div>
                  <div className="venue-foot">
                    <p>
                      from <strong>{venue.price}</strong>
                      <small> / hour</small>
                    </p>
                    <button
                      className="book"
                      onClick={() =>
                        router.push(
                          `/checkout?facility=${venue.facilityId}&venue=${encodeURIComponent(venue.name)}&sport=${encodeURIComponent(sport)}&date=${today}&time=${encodeURIComponent(venue.slots[0] ?? "18:00")}`,
                        )
                      }
                    >
                      Book a slot →
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="how shell" id="how">
        <p className="kicker">NO CALLS. NO GUESSWORK.</p>
        <h2>From search to sport in three moves.</h2>
        <div className="steps">
          <div>
            <b>01</b>
            <h3>Choose your game</h3>
            <p>Set your sport, location and preferred time.</p>
          </div>
          <div>
            <b>02</b>
            <h3>Pick a live slot</h3>
            <p>See only facilities that are actually available.</p>
          </div>
          <div>
            <b>03</b>
            <h3>Book and play</h3>
            <p>Pay securely, get directions and show up.</p>
          </div>
        </div>
      </section>

      <footer>
        <div className="shell">
          <a className="brand" href="#top">
            <span className="brand-mark">G</span>
            <span>Getbooking</span>
          </a>
          <p>Find a place to play. Book. Pay. Play.</p>
          <small>© 2026 Getbooking. Built for the game.</small>
        </div>
      </footer>
    </main>
  );
}

