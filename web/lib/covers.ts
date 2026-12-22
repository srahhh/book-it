import "server-only";
import { createClient } from "@supabase/supabase-js";
import { coverFor } from "./books";

/**
 * Books saved without a cover (the history import, or a lookup that came up empty) get another try:
 * a few at a time, each at most once a week, so nothing hammers the book sites.
 */
export async function fillMissingCovers(limit = 8): Promise<{ tried: number; found: number }> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL, key = process.env.SUPABASE_SECRET_KEY;
  if (!url || !key) return { tried: 0, found: 0 };
  const sb = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
  const weekAgo = new Date(Date.now() - 7 * 864e5).toISOString();
  const { data } = await sb.from("books").select("id, title, author")
    .is("cover_url", null).or(`cover_checked_at.is.null,cover_checked_at.lt.${weekAgo}`).limit(limit);
  let found = 0;
  for (const b of (data ?? []) as { id: string; title: string; author: string | null }[]) {
    const cover = await coverFor(b.title, b.author);
    if (cover) found++;
    await sb.from("books").update({ cover_url: cover, cover_checked_at: new Date().toISOString() }).eq("id", b.id);
  }
  return { tried: data?.length ?? 0, found };
}
