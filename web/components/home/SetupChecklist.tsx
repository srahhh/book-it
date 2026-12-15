"use client";

import { chooseMeetingBook } from "@/app/actions/books";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { friendlyError, getSupabase } from "@/lib/supabase/client";
import { Button } from "../Button";
import { Card } from "../Card";
import { TextLink } from "../TextLink";
import { Copy } from "../icons";
import { useInvite } from "./useInvite";

type Props = {
  club: { id: string; name: string; link_token: string; link_shared_at: string | null };
  memberCount: number;
  meeting: { id: string; hasBook: boolean; decideTogether: boolean } | null;
  meId: string;
};

const Tick = () => (
  <svg viewBox="0 0 24 24" width="14" height="14" fill="none" aria-hidden="true">
    <path d="M5 12l5 5 9-10" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

/** First-run checklist on Home. Hidden per device with "Hide this" / "Done". */
export function SetupChecklist({ club, memberCount, meeting, meId }: Props) {
  const router = useRouter();
  const key = `bookit:hide-setup:${club.id}`;
  const [hidden, setHidden] = useState<boolean | null>(null);
  const [shared, setShared] = useState(!!club.link_shared_at);
  const [pickNow, setPickNow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const { invite, message } = useInvite(club, meId, () => setShared(true));

  useEffect(() => { setHidden(localStorage.getItem(key) === "1"); }, [key]);

  const steps = [
    { title: "Start the club", done: true },
    { title: "Invite your people", done: shared || memberCount > 1 },
    { title: "Book the first meeting", done: !!meeting },
    { title: "Choose the first book", done: !!meeting && (meeting.hasBook || meeting.decideTogether) },
  ];
  const left = steps.filter((s) => !s.done).length;
  const next = steps.findIndex((s) => !s.done);
  if (hidden !== false) return null;

  async function decideTogether() {
    if (!meeting) return;
    setErr("");
    setBusy(true);
    const { error } = await getSupabase()!.from("meetings").update({ decide_together: true }).eq("id", meeting.id);
    setBusy(false);
    if (error) setErr(friendlyError(error)); else router.refresh();
  }

  async function setBook(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!meeting) return;
    const f = new FormData(e.currentTarget);
    const title = String(f.get("title") ?? "").trim();
    if (!title) { setErr("Add the book's title."); document.getElementById("fb-title")?.focus(); return; }
    setErr("");
    setBusy(true);
    const { error } = await chooseMeetingBook(meeting.id, title, String(f.get("author") ?? ""));
    setBusy(false);
    if (error) setErr(friendlyError({ message: error })); else { setPickNow(false); router.refresh(); }
  }

  const actions: React.ReactNode[] = [
    null,
    <Button key="i" variant="secondary" size="sm" icon={<Copy size={16} />} onClick={invite}>Copy the link</Button>,
    <TextLink key="b" href="#first-meeting">Pick a date</TextLink>,
    !meeting ? <span key="c" className="small muted-text">Opens once the meeting is booked.</span>
    : pickNow ? (
      <form method="post" key="c" className="stack" style={{ gap: 8, width: "100%" }} onSubmit={setBook}>
        <label htmlFor="fb-title" className="label">Book</label>
        <input type="text" id="fb-title" name="title" placeholder="Title or Goodreads link" autoComplete="off" maxLength={300} />
        <input type="text" name="author" placeholder="Author (optional)" aria-label="Author (optional)" maxLength={200} />
        <div className="row" style={{ gap: 20 }}>
          <Button type="submit" variant="secondary" disabled={busy}>Set the book</Button>
          <TextLink onClick={() => { setPickNow(false); setErr(""); }}>Cancel</TextLink>
        </div>
      </form>
    ) : (
      <div key="c" className="stack" style={{ gap: 8 }}>
        <span className="small">Optional. Lots of clubs pick it together at the first meeting.</span>
        <div className="row" style={{ gap: 20 }}>
          <Button variant="secondary" size="sm" onClick={() => setPickNow(true)}>I&rsquo;ll pick it now</Button>
          <TextLink onClick={decideTogether} disabled={busy}>Decide together</TextLink>
        </div>
      </div>
    ),
  ];

  return (
    <Card className="stack" aria-labelledby="setup-h">
      <div className="row" style={{ justifyContent: "space-between" }}>
        <h2 id="setup-h">{left ? "Getting started" : "You’re all set"}</h2>
        <span className="mono">{steps.length - left} of {steps.length}</span>
      </div>
      <ol className="steps">
        {steps.map((s, i) => (
          <li key={s.title} className={s.done ? "done" : undefined}>
            <span className="tick" aria-hidden="true">{s.done ? <Tick /> : i + 1}</span>
            <div className="stepbody">
              <h3>{s.title}<span className="sr-only">{s.done ? ", done" : ", to do"}</span></h3>
              {!s.done && i === next ? actions[i] : null}
            </div>
          </li>
        ))}
      </ol>
      {message ? <p className="small" role="status">{message}</p> : null}
      {err ? <p className="small error" role="alert">{err}</p> : null}
      <TextLink className="self-start" onClick={() => { localStorage.setItem(key, "1"); setHidden(true); }}>
        {left ? "Hide this" : "Done"}
      </TextLink>
    </Card>
  );
}
