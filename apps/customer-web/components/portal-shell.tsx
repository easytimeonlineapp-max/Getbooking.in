import Link from "next/link";
import type { ReactNode } from "react";

interface PortalShellProps {
  readonly role: string;
  readonly title: string;
  readonly subtitle: string;
  readonly nav?: readonly string[];
  readonly children: ReactNode;
  readonly accent?: "green" | "navy";
}

export function PortalShell({
  role,
  title,
  subtitle,
  nav = ["Overview", "Bookings", "Favourites", "Payments", "Profile"],
  children,
  accent = "green",
}: PortalShellProps) {
  return (
    <main className={`portal ${accent}`}>
      <aside>
        <Link className="brand" href="/">
          <span className="brand-mark">G</span>
          <span>Getbooking</span>
        </Link>
        <div className="portal-role">{role}</div>
        <nav>
          {nav.map((item, index) => (
            <a className={index === 0 ? "active" : ""} href="#" key={item}>
              <span>{String(index + 1).padStart(2, "0")}</span>
              {item}
            </a>
          ))}
        </nav>
        <Link className="switch-role" href="/demo-access">
          ← Switch demo role
        </Link>
      </aside>
      <section className="portal-main">
        <div className="demo-banner compact">
          <strong>Demo mode</strong>
          <span>No real authentication or financial actions</span>
        </div>
        <header>
          <div>
            <p>{subtitle}</p>
            <h1>{title}</h1>
          </div>
          <button className="avatar-button" aria-label="Open profile">
            GB
          </button>
        </header>
        {children}
      </section>
    </main>
  );
}

export function Metric({
  label,
  value,
  change,
}: {
  readonly label: string;
  readonly value: string;
  readonly change: string;
}) {
  return (
    <article className="metric">
      <span>{label}</span>
      <strong>{value}</strong>
      <small>{change}</small>
    </article>
  );
}

