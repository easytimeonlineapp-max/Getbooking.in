"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";

const roles = [
  {
    id: "customer",
    title: "Customer",
    copy: "Find and book a game, manage bookings, payments and profile.",
    href: "/account",
    mark: "CU",
    hint: "98765 43210",
  },
  {
    id: "vendor",
    title: "Venue partner",
    copy: "Run live inventory, offline bookings, pricing and settlements.",
    href: "/vendor",
    mark: "VP",
    hint: "partner@getbooking.in",
  },
  {
    id: "admin",
    title: "Platform admin",
    copy: "Operate approvals, refunds, settlements and audit controls.",
    href: "/admin",
    mark: "AD",
    hint: "admin@getbooking.in",
  },
] as const;

export default function DemoAccessPage() {
  const router = useRouter();
  const [selected, setSelected] = useState<(typeof roles)[number] | null>(null);
  const [identity, setIdentity] = useState("");

  function enter(event: FormEvent) {
    event.preventDefault();
    if (selected) router.push(selected.href);
  }

  return (
    <main className="access-page">
      <div className="access-shell">
        <Link className="brand" href="/">
          <span className="brand-mark">G</span>
          <span>Getbooking</span>
        </Link>
        <div className="demo-banner">
          <strong>Prototype access</strong>
          <span>
            Choose a role and use any demo identity. OTP/password verification
            will be connected later.
          </span>
        </div>
        <div className="access-heading">
          <p className="kicker">WELCOME BACK</p>
          <h1>Enter the marketplace.</h1>
          <p>
            Review the product exactly as each user type will experience it.
            Actions change demo state but do not affect real bookings or money.
          </p>
        </div>
        {!selected ? (
          <div className="access-grid">
            {roles.map((role) => (
              <button
                className="role-card"
                key={role.id}
                onClick={() => {
                  setSelected(role);
                  setIdentity(role.hint);
                }}
              >
                <span className="role-mark">{role.mark}</span>
                <h2>{role.title}</h2>
                <p>{role.copy}</p>
                <b>Continue →</b>
              </button>
            ))}
          </div>
        ) : (
          <form className="demo-login" onSubmit={enter}>
            <button
              className="back-link"
              type="button"
              onClick={() => setSelected(null)}
            >
              ← Choose another role
            </button>
            <span className="role-mark">{selected.mark}</span>
            <p className="kicker">{selected.title.toUpperCase()} ACCESS</p>
            <h2>Sign in to continue</h2>
            <label>
              {selected.id === "customer" ? "MOBILE NUMBER" : "EMAIL ADDRESS"}
              <input
                required
                value={identity}
                onChange={(e) => setIdentity(e.target.value)}
              />
            </label>
            <label>
              DEMO PASSWORD
              <input type="password" defaultValue="getbooking" />
            </label>
            <button className="primary login-submit" type="submit">
              Enter {selected.title} workspace →
            </button>
            <small>
              Demo shortcut: credentials are not verified in this prototype.
            </small>
          </form>
        )}
      </div>
    </main>
  );
}

