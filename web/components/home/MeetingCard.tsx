"use client";

import { useState } from "react";
import type { Rsvp } from "@/lib/home";
import { shareText } from "@/lib/share";
import { Cover } from "../Cover";
import { TextLink } from "../TextLink";
import { Calendar, Copy, Pen } from "../icons";
import { RsvpChips, useRsvp } from "./Rsvp";

export type MeetingCardProps = {
  meetingId: string;
  memberId: string;
  /** "now" from three hours in: "Happening now", no RSVP or links. */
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
};

/** The next meeting on Home: pill and RSVP count, date, time and place, the art with RSVP, then the links. */
export function MeetingCard(p: MeetingCardProps) {
  const { answer, err, pick, line } = useRsvp(p.meetingId, p.memberId, p.rsvp.mine, p.rsvp.inCount);
  const [msg, setMsg] = useState("");
  const now = p.mode === "now";

  async function copyDetails() {
    const done = await shareText(`${p.details} Details: ${window.location.origin}${p.linkPath}`, "Details copied. Paste them into your group text.");
    if (done) setMsg(done);
  }

  return (
    <section className="hero" aria-labelledby="hero-h">
      <div className="top-row">
        <div className="row" style={{ gap: 12 }}>
          <span className="pill">{p.pill}</span>
          {now ? null : <span className="rsvpn" aria-live="polite">{line}</span>}
        </div>
        {p.cover ? <Cover title={p.cover.title} src={p.cover.src} width={48} /> : null}
      </div>
      <h2 className="date" id="hero-h"><span className="upn">{now ? "Happening now" : "Up next"}</span>{p.day}</h2>
      <p className="det small">{p.det}</p>
      <div className="art">{now ? null : <RsvpChips answer={answer} pick={pick} />}</div>
      {err ? <p className="small error" role="alert">{err}</p> : null}
      {now ? null : (
        <>
          <div className="links">
            <TextLink href={`/meeting/${p.meetingId}/calendar`} file icon={<Calendar />}>Add to calendar</TextLink>
            <TextLink onClick={copyDetails} icon={<Copy />}>Copy details</TextLink>
            {p.notesHref ? <TextLink href={p.notesHref} icon={<Pen />}>Add notes</TextLink> : null}
          </div>
          {msg ? <p className="small" role="status">{msg}</p> : null}
        </>
      )}
    </section>
  );
}
