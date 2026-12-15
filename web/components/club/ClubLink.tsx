"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { friendlyError, getSupabase } from "@/lib/supabase/client";
import { Button } from "../Button";
import { TextLink } from "../TextLink";
import { Copy } from "../icons";

/** The club link: copy it, or reset it so the old one stops working for new joiners. */
export function ClubLink({ clubId, token, nudge, onNudgeDone }: { clubId: string; token: string; nudge?: string | null; onNudgeDone?: () => void }) {
  const router = useRouter();
  const [origin, setOrigin] = useState("");
  const [confirm, setConfirm] = useState(false);
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => setOrigin(window.location.origin), []);
  const url = `${origin}/join/${token}`;

  async function copy() {
    try { await navigator.clipboard.writeText(url); setMsg("Link copied. Paste it into your group text."); }
    catch { setMsg("Couldn't copy. Press and hold the link to copy it."); }
    await getSupabase()?.from("clubs").update({ link_shared_at: new Date().toISOString() }).eq("id", clubId);
  }
  async function reset() {
    setBusy(true);
    const { error } = await getSupabase()!.rpc("reset_link", { cid: clubId });
    setBusy(false); setConfirm(false);
    if (error) { setMsg(friendlyError(error)); return; }
    setMsg("New link made. The old one no longer works for new people.");
    onNudgeDone?.();
    router.refresh();
  }

  return (
    <>
      {nudge ? (
        <section className="banner stack" aria-labelledby="nudge-h">
          <h3 id="nudge-h">{nudge} is out</h3>
          <p>Reset the club link so the old one can&rsquo;t be used to rejoin.</p>
          <div className="row" style={{ gap: 20, alignItems: "center" }}>
            <Button onClick={reset} disabled={busy}>Reset link</Button>
            <TextLink onClick={onNudgeDone}>Not now</TextLink>
          </div>
        </section>
      ) : null}
      <section className="card stack" aria-labelledby="link-h">
        <h2 id="link-h">Club link</h2>
        <p className="mono" style={{ overflowWrap: "anywhere" }}>{origin ? url : " "}</p>
        {confirm ? (
          <>
            <p>The old link stops working for new people. Everyone already here stays in.</p>
            <div className="row" style={{ gap: 20, alignItems: "center" }}>
              <Button variant="secondary" onClick={reset} disabled={busy}>Reset it</Button>
              <TextLink onClick={() => setConfirm(false)} autoFocus>Cancel</TextLink>
            </div>
          </>
        ) : (
          <div className="row" style={{ gap: 20, alignItems: "center" }}>
            <Button onClick={copy} iconAfter={<Copy size={16} stroke={2} />}>Copy link</Button>
            <TextLink onClick={() => { setConfirm(true); setMsg(""); }}>Reset link</TextLink>
          </div>
        )}
        <p className="small" role="status">{msg}</p>
        <p className="small">Anyone with this link can join. Any member can share or reset it. New people see the name and description on the invite screen.</p>
      </section>
    </>
  );
}
