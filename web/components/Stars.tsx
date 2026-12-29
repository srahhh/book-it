"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { friendlyError, getSupabase } from "@/lib/supabase/client";

/** A row of five stars showing an average, with halves (read the number beside it; the stars are decoration). */
export function StarRow({ avg, size = 14 }: { avg: number; size?: number }) {
  return (
    <span className="stars" style={{ "--s": `${size}px` } as React.CSSProperties} aria-hidden="true">
      {[1, 2, 3, 4, 5].map((i) => <i key={i} className={avg >= i - 0.25 ? "on" : avg >= i - 0.75 ? "half" : ""}>★</i>)}
    </span>
  );
}

/**
 * Your 1–5 stars for a book. Saves straight away; tap your current rating again to clear it.
 * Only you see your own stars; the club sees the average.
 */
export function RatePick({ clubId, memberId, bookId, title, mine, small, onSaved }: {
  clubId: string; memberId: string; bookId: string; title: string; mine: number; small?: boolean; onSaved?: (n: number) => void;
}) {
  const router = useRouter();
  const [v, setV] = useState(mine);
  const [err, setErr] = useState("");
  async function rate(n: number) {
    const next = n === v ? 0 : n;
    const before = v;
    setV(next); setErr("");
    const sb = getSupabase()!;
    const { error } = next
      ? await sb.from("ratings").upsert({ member_id: memberId, club_id: clubId, book_id: bookId, stars: next, updated_at: new Date().toISOString() })
      : await sb.from("ratings").delete().eq("member_id", memberId).eq("book_id", bookId);
    if (error) { setV(before); setErr(friendlyError(error)); return; }
    onSaved?.(next);
    router.refresh();
  }
  return (
    <>
      <span className={small ? "rate-pick sm" : "rate-pick"} role="radiogroup" aria-label={`Your rating for ${title}`}>
        {[1, 2, 3, 4, 5].map((i) => (
          <button key={i} type="button" className={i <= v ? "star on" : "star"} role="radio" aria-checked={i === v}
            aria-label={`${i} ${i === 1 ? "star" : "stars"}`} onClick={() => rate(i)}>★</button>
        ))}
      </span>
      {err ? <p className="small error" role="alert">{err}</p> : null}
    </>
  );
}
