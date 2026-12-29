"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { friendlyError, getSupabase } from "@/lib/supabase/client";
import { Avatar } from "../Avatar";
import { Button } from "../Button";
import { Chip } from "../Chip";
import { StickerIcon } from "../notes/stickers";

export type Talk = {
  readers: { memberId: string; name: string }[];
  comments: { id: string; memberId: string; name: string; avatar: string | null; text: string }[];
};

const names = (xs: string[]) => (xs.length <= 2 ? xs.join(" and ") : `${xs.slice(0, -1).join(", ")} and ${xs.at(-1)}`);

/**
 * Talk on a shortlist option: "I've read this" (the host gets a heads-up, in case they'd rather swap it)
 * and short comments everyone in the club sees.
 */
export function OptionTalk({ optionId, title, meId, isHost, hostName, talk, settled }: {
  optionId: string; title: string; meId: string; isHost: boolean; hostName: string; talk: Talk; settled: boolean;
}) {
  const router = useRouter();
  const [readers, setReaders] = useState(talk.readers);
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");
  const mine = readers.some((r) => r.memberId === meId);
  const others = readers.filter((r) => r.memberId !== meId).map((r) => r.name);
  const who = [...(mine ? ["You"] : []), ...others];

  async function readIt() {
    const sb = getSupabase()!;
    const before = readers;
    setErr(""); setMsg("");
    if (mine) {
      setReaders(readers.filter((r) => r.memberId !== meId));
      const { error } = await sb.from("option_reads").delete().eq("option_id", optionId).eq("member_id", meId);
      if (error) { setReaders(before); setErr(friendlyError(error)); }
      return;
    }
    setReaders([...readers, { memberId: meId, name: "You" }]);
    const { error } = await sb.from("option_reads").insert({ option_id: optionId, member_id: meId });
    if (error && !error.message.includes("duplicate")) { setReaders(before); setErr(friendlyError(error)); return; }
    setMsg(`Got it. We let ${hostName} know, in case they’d rather swap it before the vote.`);
    fetch("/api/read-heads-up", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ optionId, memberId: meId }) }).catch(() => {});
  }

  async function post(e: React.FormEvent) {
    e.preventDefault();
    const t = text.trim();
    if (!t) { setErr("Write a comment first."); return; }
    setBusy(true); setErr("");
    const { error } = await getSupabase()!.from("option_comments").insert({ option_id: optionId, member_id: meId, text: t.slice(0, 300) });
    setBusy(false);
    if (error) { setErr(friendlyError(error)); return; }
    setText(""); setOpen(false);
    router.refresh();
  }

  if (settled && !who.length && !talk.comments.length) return null;
  return (
    <div className="talk stack">
      {who.length ? (
        <p className="readby"><span className="ib"><StickerIcon k="book" /></span>
          {names(who)} {who.length === 1 && who[0] !== "You" ? "has" : "have"} already read this{isHost && others.length ? ". Swap it for another option?" : ""}
        </p>
      ) : null}
      {talk.comments.map((c) => (
        <div key={c.id} className="author tc">
          <Avatar avatarKey={c.avatar} name={c.name} size="sm" />
          <p><b>{c.memberId === meId ? "You" : c.name}</b> {c.text}</p>
        </div>
      ))}
      {settled ? null : (
        <>
          <div className="row" style={{ gap: 10 }}>
            {isHost ? null : <Chip pressed={mine} onClick={readIt}>{mine ? "You’ve read it" : "I’ve read this"}</Chip>}
            <Chip onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-controls={`oc-${optionId}`}>Comment</Chip>
          </div>
          {open ? (
            <form method="post" className="stack" style={{ gap: 8 }} onSubmit={post}>
              <label className="sr-only" htmlFor={`oc-${optionId}`}>Your comment on {title}</label>
              <textarea id={`oc-${optionId}`} rows={2} maxLength={300} value={text} autoFocus placeholder="Heard it’s slow, but the ending is worth it"
                onChange={(e) => { setText(e.target.value); setErr(""); }} />
              <Button type="submit" className="self-start" disabled={busy}>{busy ? "Posting…" : "Post"}</Button>
            </form>
          ) : null}
        </>
      )}
      {err ? <p className="small error" role="alert">{err}</p> : null}
      {msg ? <p className="small" role="status">{msg}</p> : null}
    </div>
  );
}
