import Link from "next/link";

const roles = [
  {
    title: "Customer",
    copy: "Browse venues, manage bookings and view payment or refund status.",
    href: "/account",
    label: "Continue as customer",
    mark: "CU",
  },
  {
    title: "Venue partner",
    copy: "See today’s calendar, add offline bookings and monitor revenue.",
    href: "/vendor",
    label: "Open vendor portal",
    mark: "VP",
  },
  {
    title: "Platform admin",
    copy: "Review vendors, investigate bookings and supervise settlements.",
    href: "/admin",
    label: "Open admin console",
    mark: "AD",
  },
];

export default function DemoAccessPage() {
  return (
    <main className="access-page">
      <div className="access-shell">
        <Link className="brand" href="/">
          <span className="brand-mark">G</span>
          <span>Getbooking</span>
        </Link>
        <div className="demo-banner">
          <strong>Development preview</strong>
          <span>
            OTP is temporarily skipped. These screens do not authenticate or
            authorize a real user.
          </span>
        </div>
        <div className="access-heading">
          <p className="kicker">CHOOSE A WORKSPACE</p>
          <h1>
            Preview each side
            <br />
            of the marketplace.
          </h1>
          <p>
            Use these role-specific entry points to review the product flow
            while secure OTP, sessions and MFA are being built.
          </p>
        </div>
        <div className="access-grid">
          {roles.map((role) => (
            <article key={role.title}>
              <span className="role-mark">{role.mark}</span>
              <h2>{role.title}</h2>
              <p>{role.copy}</p>
              <Link href={role.href}>{role.label} →</Link>
            </article>
          ))}
        </div>
        <p className="access-note">
          Production access will replace this page with phone OTP for customers
          and stronger authentication for vendor/admin roles.
        </p>
      </div>
    </main>
  );
}

