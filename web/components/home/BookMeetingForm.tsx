"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { defaultMeetingDate } from "@/lib/dates";
import { ensureDevice, friendlyError } from "@/lib/supabase/client";
import { Button } from "../Button";
import { Chip } from "../Chip";
import { ArrowRight } from "../icons";

type Host = { id: string; name: string; isMe: boolean };

/**
 * "Book your first meeting" / "Nothing on the calendar".
 * Defaults: third Friday of next month at 6:00 pm, next person in the hosting order.
 * The first meeting asks for date and time only: the person who started the club hosts.
 */
export function BookMeetingForm({ clubId, first, hosts, compact }: {
  clubId: string; first: boolean; hosts: Host[];
  /** Just the form, for under the "while you're all here" banner. */
  compact?: boolean;
}) {
  const router = useRouter();
  const [date, setDate] = useState(defaultMeetingDate);
  const [time, setTime] = useState("18:00");
  const [host, setHost] = useState(hosts[0]?.id ?? "");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const pickHost = !first && hosts.length > 1;

  async function book(e: FormEvent) {
    e.preventDefault();
    if (!date) { setErr("Pick a date."); return; }
    setBusy(true); setErr("");
    try {
      const sb = await ensureDevice();
      const { error } = await sb.rpc("book_meeting", { cid: clubId, meeting_date: date, meeting_time: time || "18:00", host: pickHost ? host : null });
      if (error) throw error;
      router.refresh();
    } catch (e) {
      setBusy(false);
      setErr(friendlyError(e));
    }
  }

  const next = hosts[0];
  const form = (
      <form method="post" className="card stack" onSubmit={book} noValidate aria-label={compact ? "Book the next meeting" : undefined}>
        <div className="field">
          <label htmlFor="nm-date" className="label">Date</label>
          <input type="date" id="nm-date" value={date} onChange={(e) => setDate(e.target.value)} required />
        </div>
        <div className="field">
          <label htmlFor="nm-time" className="label">Time</label>
          <input type="time" id="nm-time" value={time} onChange={(e) => setTime(e.target.value)} />
        </div>
        {pickHost ? (
          <div className="field">
            <span className="label" id="nm-host">Host</span>
            <p className="small">{next.isMe ? "You’re" : `${next.name} is`} next in the hosting order.</p>
            <div className="row" role="group" aria-labelledby="nm-host">
              {hosts.map((h) => <Chip key={h.id} pressed={host === h.id} onClick={() => setHost(h.id)}>{h.isMe ? "You" : h.name}</Chip>)}
            </div>
          </div>
        ) : null}
        {err ? <p className="small error" role="alert">{err}</p> : null}
        <Button type="submit" wide disabled={busy} iconAfter={<ArrowRight size={20} />}>{busy ? "Booking…" : "Book it"}</Button>
      </form>
  );
  if (compact) return form;
  return (
    <section className="stack" id="first-meeting" aria-labelledby="bm-h">
      <div className="illo" style={{ backgroundImage: "url(/assets/illo/calendar.webp)" }} aria-hidden="true" />
      <h1 id="bm-h">{first ? "Book your first meeting" : "Nothing on the calendar"}</h1>
      <p>{first ? "Pick a date. You can change it later. No need to have a book yet." : "Once you’ve agreed on a date, anyone can add it here."}</p>
      {form}
    </section>
  );
}
