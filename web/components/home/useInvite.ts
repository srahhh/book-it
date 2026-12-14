"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { shareText } from "@/lib/share";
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
    const done = await shareText(text, "Link copied. Paste it into your group text.");
    if (done === null) return; // closed the share sheet
    setMessage(done);
    onShared?.();
    const sb = getSupabase();
    if (sb) await sb.from("clubs").update({ link_shared_at: new Date().toISOString() }).eq("id", club.id);
    router.refresh();
  }

  return { invite, message };
}
