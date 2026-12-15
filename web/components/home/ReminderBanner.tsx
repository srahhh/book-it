"use client";

import { useEffect, useRef, useState } from "react";
import { Button } from "../Button";
import { BookMeetingForm } from "./BookMeetingForm";

type Host = { id: string; name: string; isMe: boolean };

/** Once a meeting starts, with nothing booked: set the next one while everyone's in the room. */
export function ReminderBanner({ clubId, hosts }: { clubId: string; hosts: Host[] }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => { if (open) ref.current?.querySelector<HTMLInputElement>("#nm-date")?.focus(); }, [open]);
  return (
    <section className="banner stack" aria-labelledby="rem-h">
      <p className="mono">While you’re all here</p>
      <h2 id="rem-h">Set the next one before everyone leaves</h2>
      <p>You have everyone in one room. Pick a date and host now.</p>
      {open ? (
        <div ref={ref}><BookMeetingForm clubId={clubId} first={false} hosts={hosts} compact /></div>
      ) : (
        <Button variant="secondary" className="self-start" onClick={() => setOpen(true)}>Pick a date and host</Button>
      )}
    </section>
  );
}
