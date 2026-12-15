"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { friendlyError, getSupabase } from "@/lib/supabase/client";
import { Button } from "./Button";
import { Card } from "./Card";
import { rememberClub } from "./ClubTabs";

/** Got an invite? Paste it. Or start a new club, as the same you (name and picture carry over). */
export function AnotherClub({ name, avatar }: { name: string; avatar: string | null }) {
  const router = useRouter();
  const [badLink, setBadLink] = useState(false);
  const [club, setClub] = useState("");
  const [desc, setDesc] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  function openInvite(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const v = String(new FormData(e.currentTarget).get("link") ?? "");
    const m = v.match(/\/join\/([\w-]{6,64})/);
    if (!m) { setBadLink(true); document.getElementById("ac-link")?.focus(); return; }
    const from = v.match(/[?&]from=([\w-]+)/)?.[1];
    router.push(`/join/${m[1]}${from ? `?from=${from}` : ""}`);
  }

  async function start(e: FormEvent) {
    e.preventDefault();
    if (!club.trim()) { setErr("Give the club a name. You can change it later."); document.getElementById("ac-club")?.focus(); return; }
    setBusy(true); setErr("");
    const { data, error } = await getSupabase()!.rpc("create_club", {
      club_name: club.trim(), club_description: desc.trim(), member_name: name, member_avatar: avatar,
      club_timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
    });
    if (error) { setBusy(false); setErr(friendlyError(error)); return; }
    rememberClub(String(data));
    router.replace("/");
    router.refresh();
  }

  return (
    <>
      <Card className="stack" aria-labelledby="inv-h">
        <h2 id="inv-h">Got an invite?</h2>
        <form method="post" className="stack" onSubmit={openInvite} noValidate>
          <div className="field">
            <label htmlFor="ac-link" className="label">Paste your invite link</label>
            <input type="url" id="ac-link" name="link" placeholder="book-it-neon.vercel.app/join/…" autoComplete="off"
              aria-invalid={badLink || undefined} aria-describedby="ac-help" onChange={() => setBadLink(false)} />
          </div>
          <p className={badLink ? "small error" : "small"} id="ac-help" role={badLink ? "alert" : undefined}>
            {badLink ? "That doesn’t look like a Book It invite. Ask whoever invited you to send the link again."
              : "Usually you can just tap the link in your text. This is for when you opened Book It on its own."}
          </p>
          <Button type="submit" variant="secondary" className="self-start">Open invite</Button>
        </form>
      </Card>
      <Card variant="you" className="stack" aria-labelledby="new-h">
        <h2 id="new-h">Start a new one</h2>
        <form method="post" className="stack" onSubmit={start} noValidate>
          <div className="field">
            <label htmlFor="ac-club" className="label">Club name</label>
            <input type="text" id="ac-club" placeholder="Thursday Night Reads" maxLength={80} value={club}
              onChange={(e) => { setClub(e.target.value); setErr(""); }} aria-invalid={!!err || undefined} aria-describedby={err ? "ac-err" : undefined} />
          </div>
          <div className="field">
            <label htmlFor="ac-desc" className="label">What&rsquo;s it like? (optional)</label>
            <input type="text" id="ac-desc" placeholder="Work friends, one book a month…" maxLength={200} value={desc} onChange={(e) => setDesc(e.target.value)} />
          </div>
          <p className="small">You&rsquo;ll be {name} here too, with the same picture. You can change both from your profile.</p>
          {err ? <p className="small error" id="ac-err" role="alert">{err}</p> : null}
          <Button type="submit" disabled={busy} className="self-start">{busy ? "Starting…" : "Start the club!"}</Button>
        </form>
      </Card>
    </>
  );
}
