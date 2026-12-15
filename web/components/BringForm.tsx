"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { friendlyError, getSupabase } from "@/lib/supabase/client";
import { Button } from "./Button";
import { Chip } from "./Chip";
import { TextLink } from "./TextLink";
import { Wine } from "./icons";

const PICKS = ["Red", "White", "Bubbly", "Something without alcohol", "Cheese", "Something sweet", "Bread", "Ice"];

/** Claim what you're bringing: a quick pick or typed. One claim per person; claim again to change it. */
export function BringForm({ meetingId, memberId, current }: { meetingId: string; memberId: string; current: string | null }) {
  const router = useRouter();
  const [text, setText] = useState(current ?? "");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [saved, setSaved] = useState<string | null>(null);

  async function claim(e: React.FormEvent) {
    e.preventDefault();
    const what = text.trim();
    if (!what) { setErr("Pick something above or type what you’re bringing."); return; }
    setBusy(true); setErr(null); setSaved(null);
    const { error } = await getSupabase()!.from("claims")
      .upsert({ meeting_id: meetingId, member_id: memberId, text: what.slice(0, 120), updated_at: new Date().toISOString() });
    setBusy(false);
    if (error) { setErr(friendlyError(error)); return; }
    setSaved(current ? "Updated." : "Claimed. Thanks!");
    router.refresh();
  }

  async function takeBack() {
    setBusy(true); setErr(null); setSaved(null);
    const { error } = await getSupabase()!.from("claims").delete().eq("meeting_id", meetingId).eq("member_id", memberId);
    setBusy(false);
    if (error) { setErr(friendlyError(error)); return; }
    setText(""); setSaved("Taken back.");
    router.refresh();
  }

  return (
    <form method="post" className="stack" onSubmit={claim} aria-labelledby="bring-l">
      <h2 id="bring-l" className="lbl2">What are you bringing?</h2>
      <div className="row" role="group" aria-label="Quick picks">
        {PICKS.map((p) => (
          <Chip key={p} pressed={text === p} onClick={() => { setText(p); setErr(null); }}>{p}</Chip>
        ))}
      </div>
      <div className="stack" style={{ gap: 8 }}>
        <label htmlFor="bring-in">Or type it</label>
        <input type="text" id="bring-in" name="bring" value={text} maxLength={120} placeholder="Two bottles of white" autoComplete="off"
          onChange={(e) => { setText(e.target.value); setErr(null); }} aria-invalid={!!err || undefined} aria-describedby={err ? "bring-err" : undefined} />
      </div>
      {err ? <p className="error" id="bring-err" role="alert">{err}</p> : null}
      <Button type="submit" wide disabled={busy} iconAfter={<Wine />}>{busy ? "Saving…" : current ? "Update" : "Claim it"}</Button>
      <p className="small" role="status">{saved}</p>
      {current ? <TextLink className="self-start" onClick={takeBack}>Take it back</TextLink> : null}
    </form>
  );
}
