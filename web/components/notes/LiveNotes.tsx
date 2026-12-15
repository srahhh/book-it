"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { getSupabase } from "@/lib/supabase/client";

/** Keeps a book's notes current: when anyone posts, deletes or adds a sticker, refresh the page's data. */
export function LiveNotes({ clubId }: { clubId: string }) {
  const router = useRouter();
  useEffect(() => {
    const sb = getSupabase();
    if (!sb) return;
    let t: ReturnType<typeof setTimeout> | undefined;
    const refresh = () => { clearTimeout(t); t = setTimeout(() => router.refresh(), 400); };
    const ch = sb.channel(`notes:${clubId}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "notes", filter: `club_id=eq.${clubId}` }, refresh)
      .on("postgres_changes", { event: "*", schema: "public", table: "note_reactions" }, refresh)
      .subscribe();
    return () => { clearTimeout(t); sb.removeChannel(ch); };
  }, [clubId, router]);
  return null;
}
