"use client";

import { useState } from "react";
import { shareText } from "@/lib/share";
import { Avatar } from "../Avatar";
import { Button } from "../Button";
import { Copy, Plus } from "../icons";

const WORDS = ["", "one", "two", "three", "four"];

/** A small club (two to four people): a nudge to invite a few more, with the club link to send. */
export function InviteCard({ members, linkPath, clubName }: { members: { name: string; avatar: string | null }[]; linkPath: string; clubName: string }) {
  const [msg, setMsg] = useState("");
  const n = members.length;
  async function invite() {
    const done = await shareText(`Join ${clubName} on Book It: ${window.location.origin}${linkPath}`, "Link copied. Send it to a few friends.");
    if (done) setMsg(done);
  }
  return (
    <section className="card stack invcard" aria-labelledby="inv-h">
      <div className="row invavs" aria-hidden="true">
        {members.map((m, i) => <span key={i} className="invav"><Avatar avatarKey={m.avatar} name={m.name} /></span>)}
        <span className="invav more"><Plus size={18} /></span>
      </div>
      <div className="stack" style={{ gap: 6 }}>
        <h3 id="inv-h">{n === 1 ? "It’s just you so far" : `You’re ${WORDS[n] ?? n} so far`}</h3>
        <p className="small">Clubs tend to stick when there are five or more of you. Send the link to a few friends; they join in one tap.</p>
      </div>
      <div className="row" style={{ gap: 16, alignItems: "center" }}>
        <Button onClick={invite} iconAfter={<Copy size={18} />}>Copy invite link</Button>
        {msg ? <span className="small" role="status">{msg}</span> : null}
      </div>
    </section>
  );
}
