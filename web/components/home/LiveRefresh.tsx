"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { getSupabase } from "@/lib/supabase/client";

/** Keeps Home current: when anyone RSVPs or claims something for this meeting, refresh the page's data. */
export function LiveRefresh({ meetingId }: { meetingId: string }) {
  const router = useRouter();
  useEffect(() => {
    const sb = getSupabase();
    if (!sb) return;
    let t: ReturnType<typeof setTimeout> | undefined;
    const refresh = () => { clearTimeout(t); t = setTimeout(() => router.refresh(), 400); };
    const filter = `meeting_id=eq.${meetingId}`;
    const ch = sb.channel(`home:${meetingId}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "rsvps", filter }, refresh)
      .on("postgres_changes", { event: "*", schema: "public", table: "claims", filter }, refresh)
      .on("postgres_changes", { event: "*", schema: "public", table: "counts", filter }, refresh)
      .subscribe();
    return () => { clearTimeout(t); sb.removeChannel(ch); };
  }, [meetingId, router]);
  return null;
}
