"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { friendlyError, getSupabase } from "@/lib/supabase/client";
import { Button } from "../Button";

/** Leave the club, or stay. With other clubs, Home opens on the next one; otherwise the "You've left" screen. */
export function LeaveClub({ clubId, clubName, otherClubs }: { clubId: string; clubName: string; otherClubs: number }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  async function leave() {
    setBusy(true);
    const { error } = await getSupabase()!.rpc("leave_club", { cid: clubId });
    if (error) { setBusy(false); setErr(friendlyError(error)); return; }
    document.cookie = "bookit-club=; path=/; max-age=0";
    router.replace(otherClubs ? "/" : `/left?club=${encodeURIComponent(clubName)}`);
    router.refresh();
  }
  return (
    <div className="stack">
      <Button wide variant="secondary" onClick={leave} disabled={busy}>{busy ? "Leaving…" : "Leave the club"}</Button>
      <Button wide href="/club">Stay</Button>
      {err ? <p className="error" role="alert">{err}</p> : null}
    </div>
  );
}
