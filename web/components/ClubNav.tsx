"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

// Which tab lights up for each route (the prototype's data-tab lists).
const TABS = [
  { href: "/", label: "Home", match: ["/"] },
  { href: "/vote", label: "Vote", match: ["/vote", "/rank", "/count", "/history"] },
  { href: "/bring", label: "Bring", match: ["/bring"] },
  { href: "/notes", label: "Notes", match: ["/notes"] },
];
const FOOT = [
  { href: "/club", label: "Club", match: ["/club"] },
  { href: "/profile", label: "Your profile", match: ["/profile"] },
];

const isOn = (path: string, match: string[]) =>
  match.some((m) => (m === "/" ? path === "/" : path === m || path.startsWith(m + "/")));

/**
 * One nav, two layouts: a four-tab bar stuck to the bottom on phones and tablets,
 * a left sidebar (logo, club name, tabs, then Club and Your profile) from 960px.
 */
export function ClubNav({ clubName }: { clubName?: string }) {
  const path = usePathname();
  return (
    <nav className="tabs" aria-label="Club">
      <Link className="side-only side-logo" href="/" aria-label="Book It home">
        <img src="/assets/logo-book.png" alt="" width={110} height={79} />
      </Link>
      {clubName ? <p className="side-only side-club mono">{clubName}</p> : null}
      {TABS.map((t) => (
        <Link key={t.href} href={t.href} aria-current={isOn(path, t.match) ? "page" : undefined}>{t.label}</Link>
      ))}
      {FOOT.map((t, i) => (
        <Link key={t.href} href={t.href} className={i === 0 ? "side-only side-gap" : "side-only"} aria-current={isOn(path, t.match) ? "page" : undefined}>
          {t.label}
        </Link>
      ))}
    </nav>
  );
}
