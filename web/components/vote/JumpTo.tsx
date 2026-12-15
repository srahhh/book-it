"use client";

import { useEffect } from "react";

/** Glide like the prototype: ease-in-out, longer for longer trips (at most 0.9 s); instant when motion is reduced. */
function easeTo(el: HTMLElement, done: () => void) {
  const y0 = window.scrollY;
  const margin = parseFloat(getComputedStyle(el).scrollMarginTop) || 0;
  const y1 = Math.max(0, Math.min(el.getBoundingClientRect().top + y0 - margin, document.documentElement.scrollHeight - innerHeight));
  if (matchMedia("(prefers-reduced-motion: reduce)").matches || Math.abs(y1 - y0) < 2) { window.scrollTo(0, y1); done(); return; }
  const dur = Math.min(900, 380 + Math.abs(y1 - y0) * 0.35), t0 = performance.now();
  const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const step = (now: number) => {
    const t = Math.min(1, (now - t0) / dur);
    window.scrollTo(0, y0 + (y1 - y0) * ease(t));
    if (t < 1) requestAnimationFrame(step); else done();
  };
  requestAnimationFrame(step);
}

/** From a cover on Home (/vote?book=…): glide down to that book's card and flash a ring around it. */
export function JumpTo({ bookId }: { bookId: string | null }) {
  useEffect(() => {
    if (!bookId) return;
    // Tidy the address so a refresh doesn't jump again.
    history.replaceState(history.state, "", location.pathname);
    const el = document.querySelector<HTMLElement>(`[data-book="${CSS.escape(bookId)}"]`);
    if (!el) return;
    // Start from the top of the shortlist, as a fresh page would, then glide down.
    window.scrollTo(0, 0);
    el.focus({ preventScroll: true });
    const id = requestAnimationFrame(() => easeTo(el, () => {
      el.classList.remove("flash"); void el.offsetWidth; el.classList.add("flash");
    }));
    return () => cancelAnimationFrame(id);
  }, [bookId]);
  return null;
}
