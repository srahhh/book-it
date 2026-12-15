"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";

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
 * One nav, two layouts: a glass tab bar stuck to the bottom on phones and tablets,
 * a left sidebar (logo, club name, tabs, then Club and Your profile) from 960px.
 *
 * On the bar, a yellow pill slides to the tab you tap. You can also press on the bar and
 * drag along it: the pill follows your finger, and letting go opens that tab.
 */
export function ClubNav({ clubName }: { clubName?: string }) {
  const path = usePathname();
  const router = useRouter();
  const current = TABS.findIndex((t) => isOn(path, t.match));

  // pending: a tab we're on our way to (shown before the page arrives); drag: where the finger is.
  const [pending, setPending] = useState<number | null>(null);
  const [drag, setDrag] = useState<number | null>(null);
  const track = useRef<HTMLDivElement>(null);
  const gesture = useRef<{ id: number; x: number; y: number; moved: boolean } | null>(null);
  const swallowClick = useRef(false);

  useEffect(() => { setPending(null); }, [path]);

  const shown = drag ?? pending ?? current;

  const indexAt = (clientX: number) => {
    const r = track.current!.getBoundingClientRect();
    const i = Math.floor(((clientX - r.left) / r.width) * TABS.length);
    return Math.max(0, Math.min(TABS.length - 1, i));
  };

  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!e.isPrimary || e.button !== 0) return;
    gesture.current = { id: e.pointerId, x: e.clientX, y: e.clientY, moved: false };
  };
  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const g = gesture.current;
    if (!g || g.id !== e.pointerId) return;
    if (!g.moved) {
      const dx = Math.abs(e.clientX - g.x), dy = Math.abs(e.clientY - g.y);
      if (dy > dx && dy > 8) { gesture.current = null; return; } // a scroll, not a drag
      if (dx < 8) return;
      g.moved = true;
      track.current!.setPointerCapture(e.pointerId);
    }
    setDrag(indexAt(e.clientX));
  };
  const endGesture = (e: React.PointerEvent<HTMLDivElement>, commit: boolean) => {
    const g = gesture.current;
    gesture.current = null;
    if (!g || !g.moved) return;
    swallowClick.current = true; // the drag ends on a link; don't let it count as a tap too
    setTimeout(() => { swallowClick.current = false; }, 0);
    const i = indexAt(e.clientX);
    setDrag(null);
    if (!commit) return;
    if (i !== current) { setPending(i); router.push(TABS[i].href); }
  };

  return (
    <nav className="tabs" aria-label="Club">
      <Link className="side-only side-logo" href="/" aria-label="Book It home">
        <img src="/assets/logo-book.png" alt="" width={110} height={79} />
      </Link>
      {clubName ? <p className="side-only side-club mono">{clubName}</p> : null}
      <div
        ref={track}
        className={drag !== null ? "tab-track dragging" : "tab-track"}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={(e) => endGesture(e, true)}
        onPointerCancel={(e) => endGesture(e, false)}
        onClickCapture={(e) => { if (swallowClick.current) { e.preventDefault(); e.stopPropagation(); } }}
      >
        <span className="tab-pill" aria-hidden="true" hidden={shown < 0} style={{ "--i": Math.max(shown, 0) } as React.CSSProperties} />
        {TABS.map((t, i) => (
          <Link
            key={t.href}
            href={t.href}
            draggable={false}
            aria-current={i === current ? "page" : undefined}
            data-lit={i === shown ? "" : undefined}
            onClick={() => { if (i !== current) setPending(i); }}
          >
            {t.label}
          </Link>
        ))}
      </div>
      {FOOT.map((t, i) => (
        <Link key={t.href} href={t.href} className={i === 0 ? "side-only side-gap" : "side-only"} aria-current={isOn(path, t.match) ? "page" : undefined}>
          {t.label}
        </Link>
      ))}
    </nav>
  );
}
