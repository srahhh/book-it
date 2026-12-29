"use client";

import Link from "next/link";
import { ClubTabs } from "./ClubTabs";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useLayoutEffect, useRef, useState } from "react";

// Which tab lights up for each route (the prototype's data-tab lists).
const TABS = [
  { href: "/", label: "Home", match: ["/"] },
  { href: "/meet", label: "Meet", match: ["/meet", "/vote", "/bring"] },
  { href: "/books", label: "Books", match: ["/books", "/notes", "/vote/history"] },
];
const FOOT = [
  { href: "/profile", label: "Your profile", match: ["/profile", "/picture", "/another"] },
  { href: "/club", label: "Club", match: ["/club"] },
];

// How closely a route matches: the longest prefix wins, so /vote/history is Books, not Meet.
const score = (path: string, match: string[]) =>
  Math.max(-1, ...match.map((m) => (m === "/" ? (path === "/" ? 1 : -1) : path === m || path.startsWith(m + "/") ? m.length : -1)));
const best = (path: string) => {
  let top = -1, href: string | null = null;
  for (const t of [...TABS, ...FOOT]) { const s = score(path, t.match); if (s > top) { top = s; href = t.href; } }
  return href;
};

/**
 * One nav, two layouts: a glass tab bar (Home, Meet, Books) stuck to the bottom on phones and tablets,
 * a left sidebar from 960px: the tabs, then Your profile and Club, and the club switcher at the bottom
 * when you're in more than one club.
 *
 * One yellow pill marks where you are. On the bar it slides to the tab you tap, and you can
 * press and drag along the bar: the pill follows your finger, and letting go opens that tab.
 * In the sidebar the same pill slides up and down, Club and Your profile included.
 */
export function ClubNav({ clubs, currentClubId }: { clubs: { clubId: string; name: string; needsYou: boolean }[]; currentClubId?: string }) {
  const path = usePathname();
  const router = useRouter();
  const currentHref = best(path);
  const current = TABS.findIndex((t) => t.href === currentHref);

  // pending: where we're on our way to (shown before the page arrives); drag: where the finger is.
  const [pending, setPending] = useState<string | null>(null);
  const [drag, setDrag] = useState<number | null>(null);
  const track = useRef<HTMLDivElement>(null);
  const gesture = useRef<{ id: number; x: number; y: number; moved: boolean } | null>(null);
  const swallowClick = useRef(false);

  useEffect(() => { setPending(null); }, [path]);

  const shownHref = drag !== null ? TABS[drag].href : pending ?? currentHref;
  const shown = TABS.findIndex((t) => t.href === shownHref);

  // The sidebar pill is placed by measuring the lit link. The first placement (and any resize) doesn't animate.
  const nav = useRef<HTMLElement>(null);
  const sidePill = useRef<HTMLSpanElement>(null);
  const placed = useRef(false);
  useLayoutEffect(() => {
    const place = (still: boolean) => {
      const pill = sidePill.current;
      if (!pill) return;
      const a = nav.current?.querySelector<HTMLAnchorElement>("a[data-lit]");
      if (!a || !a.offsetParent || !window.matchMedia("(min-width: 960px)").matches) { pill.hidden = true; placed.current = false; return; }
      const jump = still || !placed.current;
      pill.classList.toggle("still", jump);
      pill.hidden = false;
      pill.style.width = `${a.offsetWidth}px`;
      pill.style.height = `${a.offsetHeight}px`;
      pill.style.setProperty("--x", `${a.offsetLeft}px`);
      pill.style.setProperty("--y", `${a.offsetTop}px`);
      placed.current = true;
      if (jump) requestAnimationFrame(() => requestAnimationFrame(() => pill.classList.remove("still")));
    };
    place(false);
    const onResize = () => place(true);
    window.addEventListener("resize", onResize);
    let live = true;
    document.fonts?.ready.then(() => { if (live) place(true); });
    return () => { live = false; window.removeEventListener("resize", onResize); };
  }, [shownHref]);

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
    if (i !== current) { setPending(TABS[i].href); router.push(TABS[i].href); }
  };

  return (
    <nav ref={nav} className="tabs" aria-label="Club">
      <span ref={sidePill} className="side-pill" aria-hidden="true" hidden />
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
            onClick={() => { if (t.href !== currentHref) setPending(t.href); }}
          >
            {t.label}
          </Link>
        ))}
      </div>
      {FOOT.map((t, i) => (
        <Link
          key={t.href}
          href={t.href}
          className={i === 0 ? "side-only side-gap" : "side-only"}
          aria-current={t.href === currentHref ? "page" : undefined}
          data-lit={t.href === shownHref ? "" : undefined}
          onClick={() => { if (t.href !== currentHref) setPending(t.href); }}
        >
          {t.label}
        </Link>
      ))}
      {currentClubId && clubs.length > 1 ? <div className="side-only side-clubs"><ClubTabs clubs={clubs} currentId={currentClubId} /></div> : null}
      {/* the grey book's spine dips into the top of the menu, like the strip on phones */}
      <svg className="side-only side-dip" viewBox="0 0 273 36" preserveAspectRatio="none" aria-hidden="true" focusable="false">
        <rect width="273" height="36" fill="currentColor" />
        <path transform="translate(0 16)" fill="var(--side)" d="M0 0L122.49 0C129.65 0 136.3 3.48 140.01 9.18L143.14 13.98L146.27 9.18C149.99 3.48 156.63 0 163.8 0L273 0L273 20.33L0 20.33Z" />
      </svg>
    </nav>
  );
}
