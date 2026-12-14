"use client";

import { useRouter } from "next/navigation";
import { useRef, useState, type PointerEvent } from "react";
import { genreKey } from "@/lib/genre";
import { friendlyError, getSupabase } from "@/lib/supabase/client";
import { Button } from "../Button";
import { Cover } from "../Cover";
import { ArrowDown, ArrowUp } from "../icons";

type Item = { id: string; title: string; cover: string | null; genre: string | null };

/**
 * Rank them: 1 is the option you most want to read. Drag a row, or use its arrows (keyboard and
 * screen readers). Seal my ballot saves it; only you can ever see it.
 */
export function RankList({ meetingId, items }: { meetingId: string; items: Item[] }) {
  const router = useRouter();
  const [order, setOrder] = useState(items);
  const [dragging, setDragging] = useState<string | null>(null);
  const [said, setSaid] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const list = useRef<HTMLOListElement>(null);

  function move(id: string, to: number, announce = true) {
    setOrder((o) => {
      const from = o.findIndex((x) => x.id === id);
      if (from < 0 || to < 0 || to >= o.length || to === from) return o;
      const next = [...o];
      const [it] = next.splice(from, 1);
      next.splice(to, 0, it);
      if (announce) setSaid(`${it.title}, now ${to + 1} of ${o.length}.`);
      return next;
    });
  }

  function arrow(id: string, d: -1 | 1) {
    const i = order.findIndex((x) => x.id === id);
    move(id, i + d);
    // Keep focus on the same arrow as the row moves, or the other one at the ends.
    requestAnimationFrame(() => {
      const j = i + d;
      const btn = list.current?.querySelector<HTMLButtonElement>(`[data-id="${id}"] button[data-d="${d}"]`);
      const other = list.current?.querySelector<HTMLButtonElement>(`[data-id="${id}"] button[data-d="${-d}"]`);
      (j === 0 || j === order.length - 1 ? other : btn)?.focus();
    });
  }

  function down(e: PointerEvent<HTMLOListElement>) {
    if ((e.target as HTMLElement).closest("button")) return;
    const li = (e.target as HTMLElement).closest<HTMLLIElement>("li[data-id]");
    if (!li) return;
    setDragging(li.dataset.id!);
    e.currentTarget.setPointerCapture(e.pointerId);
  }
  function drag(e: PointerEvent<HTMLOListElement>) {
    if (!dragging || !list.current) return;
    const rows = [...list.current.querySelectorAll<HTMLLIElement>("li[data-id]")];
    const to = rows.findIndex((r) => { const b = r.getBoundingClientRect(); return e.clientY >= b.top && e.clientY <= b.bottom; });
    if (to >= 0 && rows[to].dataset.id !== dragging) move(dragging, to, false);
  }
  function up() {
    if (!dragging) return;
    const i = order.findIndex((x) => x.id === dragging);
    setSaid(`${order[i].title}, now ${i + 1} of ${order.length}.`);
    setDragging(null);
  }

  async function seal() {
    setBusy(true); setErr("");
    const { error } = await getSupabase()!.rpc("seal_ballot", { mid: meetingId, ranking: order.map((x) => x.id) });
    if (error) { setBusy(false); setErr(friendlyError(error)); router.refresh(); return; }
    router.replace("/vote/rank");
    router.refresh();
  }

  return (
    <>
      <ol className="rank" ref={list} onPointerDown={down} onPointerMove={drag} onPointerUp={up} onPointerCancel={up}>
        {order.map((b, i) => (
          <li key={b.id} data-id={b.id} className={dragging === b.id ? "drag" : undefined}>
            <Cover title={b.title} src={b.cover} width={44} />
            <div className="t">
              <h3>{b.title}</h3>
              {b.genre ? <span className="genre" style={{ background: `var(--genre-${genreKey(b.genre)})` }}>{b.genre}</span> : null}
            </div>
            <div className="mv">
              <button type="button" data-d="-1" onClick={() => arrow(b.id, -1)} disabled={i === 0} aria-label={`Move ${b.title} up`}><ArrowUp /></button>
              <button type="button" data-d="1" onClick={() => arrow(b.id, 1)} disabled={i === order.length - 1} aria-label={`Move ${b.title} down`}><ArrowDown /></button>
            </div>
          </li>
        ))}
      </ol>
      <p className="sr-only" role="status" aria-live="polite">{said}</p>
      {err ? <p className="small error" role="alert">{err}</p> : null}
      <Button wide onClick={seal} disabled={busy}>{busy ? "Sealing…" : "Seal my ballot"}</Button>
    </>
  );
}
