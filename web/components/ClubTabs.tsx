"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useTransition } from "react";

export const rememberClub = (id: string) => { document.cookie = `bookit-club=${id}; path=/; max-age=31536000; samesite=lax`; };

/**
 * The club switcher, with two or three clubs: one pill per club, in your order, the current one in yellow.
 * A dot marks a club that needs you (an RSVP, a ranking, or something to bring). On phones it runs to the screen edge.
 */
export function ClubTabs({ clubs, currentId }: { clubs: { clubId: string; name: string; needsYou: boolean }[]; currentId: string }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const nav = useRef<HTMLElement>(null);
  // Keep the current club in view when the pills scroll sideways on a phone.
  useEffect(() => {
    const el = nav.current, on = el?.querySelector<HTMLElement>('[aria-current="true"]');
    if (el && on && (on.offsetLeft + on.offsetWidth > el.scrollLeft + el.clientWidth || on.offsetLeft < el.scrollLeft)) el.scrollLeft = on.offsetLeft - 4;
  }, [currentId]);
  if (clubs.length < 2) return null;
  return (
    <nav ref={nav} className="clubtabs" aria-label="Your clubs" aria-busy={pending || undefined}>
      {clubs.map((c) => (
        <button key={c.clubId} type="button" aria-current={c.clubId === currentId ? "true" : undefined}
          onClick={() => { if (c.clubId === currentId) return; rememberClub(c.clubId); start(() => router.refresh()); }}>
          {c.name}
          {c.needsYou && c.clubId !== currentId ? <><span className="need" aria-hidden="true" /><span className="sr-only">, needs you</span></> : null}
        </button>
      ))}
    </nav>
  );
}
