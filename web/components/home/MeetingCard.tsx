"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { friendlyError, getSupabase } from "@/lib/supabase/client";
import { Button } from "../Button";
import type { Rsvp } from "@/lib/home";
import { shareText } from "@/lib/share";
import { Cover } from "../Cover";
import { TextLink } from "../TextLink";
import { Calendar, Copy, Pen } from "../icons";
import { RsvpChips, useRsvp } from "./Rsvp";

export type MeetingCardProps = {
  meetingId: string;
  memberId: string;
  /** "now" once it starts: "Happening now", no RSVP or links. */
  mode: "upcoming" | "now";
  pill: string;
  day: string;
  det: string;
  cover: { title: string; src: string | null } | null;
  rsvp: { mine: Rsvp | null; inCount: number };
  /** What Copy details shares; the club link (a path on this site) goes on the end. */
  details: string;
  linkPath: string;
  notesHref: string | null;
  /** Current values for Edit: "2027-01-15", "18:00", the place as typed, and the default ("Bea’s place"). */
  edit: { date: string; time: string; place: string; placeHint: string };
};

/** The next meeting on Home: pill and cover, date, time and place with the RSVP count, the art with RSVP, then the links. */
export function MeetingCard(p: MeetingCardProps) {
  const { answer, err, pick, line } = useRsvp(p.meetingId, p.memberId, p.rsvp.mine, p.rsvp.inCount);
  const [msg, setMsg] = useState("");
  const now = p.mode === "now";
  const router = useRouter();
  const [editing, setEditing] = useState(false);
  const [date, setDate] = useState(p.edit.date);
  const [time, setTime] = useState(p.edit.time);
  const [place, setPlace] = useState(p.edit.place);
  const [busy, setBusy] = useState(false);
  const [editErr, setEditErr] = useState("");

  function open() { setDate(p.edit.date); setTime(p.edit.time); setPlace(p.edit.place); setEditErr(""); setMsg(""); setEditing(true); }
  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!date) { setEditErr("Pick a date."); return; }
    setBusy(true);
    const { error } = await getSupabase()!.rpc("update_meeting", { mid: p.meetingId, meeting_date: date, meeting_time: time || "18:00", meeting_place: place });
    setBusy(false);
    if (error) { setEditErr(friendlyError(error)); return; }
    setEditing(false); setMsg("Saved. Everyone sees the new details, and it’s in Recent changes.");
    router.refresh();
  }

  async function copyDetails() {
    const done = await shareText(`${p.details} Details: ${window.location.origin}${p.linkPath}`, "Details copied. Paste them into your group text.");
    if (done) setMsg(done);
  }

  return (
    <section className="hero" aria-labelledby="hero-h">
      <div className="top-row">
        <span className="pill">{p.pill}</span>
        {p.cover ? (p.notesHref
          ? <Link href={p.notesHref} className="tobook" aria-label={`${p.cover.title}: notes`}><Cover title={p.cover.title} src={p.cover.src} width={48} /></Link>
          : <Cover title={p.cover.title} src={p.cover.src} width={48} />) : null}
      </div>
      <h2 className="date" id="hero-h"><span className="upn">{now ? "Happening now" : "Up next"}</span>{p.day}</h2>
      <p className="det small">{p.det}{now ? null : <> <span aria-live="polite">{line}.</span></>}</p>
      {now ? null : <div className="rsvp-side"><RsvpChips answer={answer} pick={pick} /></div>}
      <div className="art">{/* The looping snow scene (Figma: Seedance hero). The poster is the still, for reduced motion and before it loads. */}<video className="art-vid" autoPlay muted loop playsInline preload="metadata" poster="/assets/illo/hero-poster.webp" aria-hidden="true" tabIndex={-1}><source src="/assets/illo/hero.mp4" type="video/mp4" /></video>{now ? null : <RsvpChips answer={answer} pick={pick} />}</div>
      {err ? <p className="small error" role="alert">{err}</p> : null}
      {now ? null : (
        <>
          <div className="links">
            <TextLink href={`/meeting/${p.meetingId}/calendar`} file icon={<Calendar />}>Add to calendar</TextLink>
            <TextLink onClick={copyDetails} icon={<Copy />}>Copy details</TextLink>
            {editing ? null : <TextLink onClick={open} icon={<Pen />}>Change date or place</TextLink>}
          </div>
          {editing ? (
            <form method="post" className="stack editmeet" onSubmit={save} noValidate aria-label="Change the meeting">
              <div className="row" style={{ gap: 12, flexWrap: "nowrap" }}>
                <div className="stack" style={{ gap: 8, flex: 1 }}>
                  <label htmlFor="em-date">Date</label>
                  <input type="date" id="em-date" value={date} onChange={(e) => setDate(e.target.value)} required autoFocus />
                </div>
                <div className="stack" style={{ gap: 8, flex: 1 }}>
                  <label htmlFor="em-time">Time</label>
                  <input type="time" id="em-time" value={time} onChange={(e) => setTime(e.target.value)} />
                </div>
              </div>
              <div className="stack" style={{ gap: 8 }}>
                <label htmlFor="em-place">Place</label>
                <input type="text" id="em-place" maxLength={120} value={place} placeholder={p.edit.placeHint || "Where you’re meeting"} onChange={(e) => setPlace(e.target.value)} />
              </div>
              {editErr ? <p className="small error" role="alert">{editErr}</p> : null}
              <p className="small">Anyone in the club can change these. Everyone sees it in Recent changes.</p>
              <div className="row" style={{ gap: 20, alignItems: "center" }}>
                <Button type="submit" disabled={busy}>{busy ? "Saving…" : "Save changes"}</Button>
                <TextLink onClick={() => setEditing(false)}>Cancel</TextLink>
              </div>
            </form>
          ) : null}
          {msg ? <p className="small" role="status">{msg}</p> : null}
        </>
      )}
    </section>
  );
}
