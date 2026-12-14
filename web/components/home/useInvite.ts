"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { getSupabase } from "@/lib/supabase/client";

/**
 * Share the club link: the phone's share sheet where there is one, otherwise copy to the clipboard.
 * Marks the club's link as shared, which ticks "Invite your people".
 */
export function useInvite(club: { id: string; name: string; link_token: string }, fromMember: string, onShared?: () => void) {
  const router = useRouter();
  const [message, setMessage] = useState("");

  async function invite() {
    const url = `${window.location.origin}/join/${club.link_token}?from=${fromMember}`;
    const text = `Join ${club.name} on Book It: ${url}`;
    let done = "";
    try {
      if (navigator.share) {
        await navigator.share({ text });
        done = "Shared.";
      } else {
        await navigator.clipboard.writeText(text);
        done = "Link copied. Paste it into your group text.";
      }
    } catch (e) {
      if ((e as Error)?.name === "AbortError") return; // closed the share sheet
      try { await navigator.clipboard.writeText(text); done = "Link copied. Paste it into your group text."; }
      catch { done = `Copy this into your group text: ${text}`; }
    }
    setMessage(done);
    onShared?.();
    const sb = getSupabase();
    if (sb) await sb.from("clubs").update({ link_shared_at: new Date().toISOString() }).eq("id", club.id);
    router.refresh();
  }

  return { invite, message };
}
