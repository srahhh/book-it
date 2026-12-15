"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { friendlyError, getSupabase } from "@/lib/supabase/client";
import { Button } from "../Button";

/** Leave the club, or stay. If you're the last one in it (`last`), leaving deletes the club. With other clubs, Home opens on the next one; otherwise the "You've left" screen. */
export function LeaveClub({ clubId, clubName, last, otherClubs }: { clubId: string; clubName: string; last: boolean; otherClubs: number }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  async function leave() {
    setBusy(true);
    const { error } = await getSupabase()!.rpc("leave_club", { cid: clubId, delete_club: last });
    // Someone joined or left since this page opened: refresh, so the warning matches what leaving will do.
    if (error) { setBusy(false); setErr(friendlyError(error)); router.refresh(); return; }
    document.cookie = "bookit-club=; path=/; max-age=0";
    router.replace(otherClubs ? "/" : `/left?club=${encodeURIComponent(clubName)}${last ? "&deleted=1" : ""}`);
    router.refresh();
  }
  return (
    <div className="stack">
      <Button wide variant="secondary" onClick={leave} disabled={busy}>{last ? (busy ? "Deleting…" : "Leave and delete the club") : busy ? "Leaving…" : "Leave the club"}</Button>
      <Button wide href="/club">{last ? "Keep the club" : "Stay"}</Button>
      {err ? <p className="error" role="alert">{err}</p> : null}
    </div>
  );
}
