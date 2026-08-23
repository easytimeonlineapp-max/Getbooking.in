"use client";

import Link from "next/link";
import type { ReactNode } from "react";

interface PortalShellProps {
  readonly role: string;
  readonly title: string;
  readonly subtitle: string;
  readonly nav: readonly string[];
  readonly active: string;
  readonly onNavigate: (item: string) => void;
  readonly children: ReactNode;
  readonly accent?: "green" | "navy";
  readonly userName: string;
}

export function PortalShell({
  role,
  title,
  subtitle,
  nav,
  active,
  onNavigate,
  children,
  accent = "green",
  userName,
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
            <button
              className={active === item ? "active" : ""}
              key={item}
              onClick={() => onNavigate(item)}
            >
              <span>{String(index + 1).padStart(2, "0")}</span>
              {item}
            </button>
          ))}
        </nav>
        <Link className="switch-role" href="/demo-access">
          ← Log out / switch role
        </Link>
      </aside>
      <section className="portal-main">
        <div className="demo-banner compact">
          <strong>Prototype</strong>
          <span>
            Demo data · real authentication and API connection pending
          </span>
        </div>
        <header>
          <div>
            <p>{subtitle}</p>
            <h1>{title}</h1>
          </div>
          <div className="profile-chip">
            <span>{userName.slice(0, 2).toUpperCase()}</span>
            <div>
              <strong>{userName}</strong>
              <small>{role}</small>
            </div>
          </div>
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

export function EmptyState({
  title,
  copy,
}: {
  readonly title: string;
  readonly copy: string;
}) {
  return (
    <div className="empty-state">
      <b>◎</b>
      <h3>{title}</h3>
      <p>{copy}</p>
    </div>
  );
}

