"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { friendlyError, getSupabase } from "@/lib/supabase/client";
import { Button } from "./Button";
import { Chip } from "./Chip";
import { Close, Plus } from "./icons";

const PICKS = ["Red", "White", "Bubbly", "Something without alcohol", "Cheese", "Something sweet", "Bread", "Ice"];
const MAX = 120; // one claim per person per meeting, up to 120 characters in all
const SEP = ", ";
export const splitClaim = (t: string | null) => (t ? t.split(SEP).map((x) => x.trim()).filter(Boolean) : []);

/**
 * What you're bringing: tap quick picks or type your own, as many things as you like.
 * Everything saves as you go (into your one claim for the meeting, joined with commas).
 */
export function BringForm({ meetingId, memberId, current }: { meetingId: string; memberId: string; current: string | null }) {
  const router = useRouter();
  const [items, setItems] = useState(splitClaim(current));
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [saved, setSaved] = useState<string | null>(null);

  async function save(next: string[], msg: string) {
    const joined = next.join(SEP);
    if (joined.length > MAX) { setErr("That’s plenty! Take something off to add more."); return false; }
    const before = items;
    setItems(next); setBusy(true); setErr(null); setSaved(null);
    const sb = getSupabase()!;
    const { error } = next.length
      ? await sb.from("claims").upsert({ meeting_id: meetingId, member_id: memberId, text: joined, updated_at: new Date().toISOString() })
      : await sb.from("claims").delete().eq("meeting_id", meetingId).eq("member_id", memberId);
    setBusy(false);
    if (error) { setItems(before); setErr(friendlyError(error)); return false; }
    setSaved(msg);
    router.refresh();
    return true;
  }

  const has = (x: string) => items.some((i) => i.toLowerCase() === x.toLowerCase());
  const toggle = (p: string) => (has(p) ? save(items.filter((i) => i.toLowerCase() !== p.toLowerCase()), `Took off ${p}.`) : save([...items, p], `Added ${p}.`));

  async function add(e: React.FormEvent) {
    e.preventDefault();
    const what = text.trim().replace(/,/g, " ").replace(/\s+/g, " ");
    if (!what) { setErr("Type what you’re bringing, or tap something above."); return; }
    if (has(what)) { setText(""); return; }
    if (await save([...items, what], `Added ${what}.`)) setText("");
  }

  return (
    <section className="stack" aria-labelledby="bring-l">
      <h2 id="bring-l" className="lbl2">What are you bringing?</h2>
      {items.length ? (
        <ul className="row mines" aria-label="You’re bringing">
          {items.map((i) => (
            <li key={i} className="mine">{i}
              <button type="button" className="iconbtn sm" aria-label={`Take off ${i}`} disabled={busy} onClick={() => save(items.filter((x) => x !== i), `Took off ${i}.`)}><Close size={14} /></button>
            </li>
          ))}
        </ul>
      ) : null}
      <div className="row" role="group" aria-label="Quick picks">
        {PICKS.map((p) => <Chip key={p} pressed={has(p)} onClick={() => toggle(p)}>{p}</Chip>)}
      </div>
      <form method="post" className="stack" style={{ gap: 8 }} onSubmit={add}>
        <label htmlFor="bring-in">Something else</label>
        <div className="row addrow" style={{ gap: 12, flexWrap: "nowrap" }}>
          <input type="text" id="bring-in" name="bring" value={text} maxLength={60} placeholder="Two bottles of white" autoComplete="off"
            onChange={(e) => { setText(e.target.value); setErr(null); }} aria-invalid={!!err || undefined} aria-describedby={err ? "bring-err" : undefined} />
          <Button type="submit" variant="secondary" disabled={busy} iconAfter={<Plus />}>Add</Button>
        </div>
      </form>
      {err ? <p className="error" id="bring-err" role="alert">{err}</p> : null}
      <p className="small" role="status">{saved}</p>
    </section>
  );
}
