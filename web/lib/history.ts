import "server-only";
import { fmt } from "./dates";
import { getServerSupabase } from "./supabase/server";

export type HistBook = {
  id: string; title: string; author: string | null; cover_url: string | null;
  /** Who suggested it, for options from a vote. */
  by: string | null;
  picked: boolean;
  hand: boolean;
  /** Whether the club has notes for it (the book being read or on the shelf). */
  notes: boolean;
};
export type HistMonth = {
  key: string;
  /** Sort key, "2026-11"; undated books added by hand get "". */
  ym: string;
  year: string;
  label: string;
  /** "Bea hosted", "Vote not counted yet" or "Added by hand". */
  sub: string;
  books: HistBook[];
};

type Book = { id: string; title: string; author: string | null; cover_url: string | null };

/**
 * Every book we've ranked: each vote's options (who suggested them, which won, who hosted), plus books
 * that reached the shelf without a vote in the app (added by hand, or picked another way), under their month.
 */
export async function getHistory(clubId: string, tz: string, meId: string, readingBookId: string | null): Promise<HistMonth[]> {
  const sb = (await getServerSupabase())!;
  const [{ data: meetings }, { data: shelf }] = await Promise.all([
    sb.from("meetings")
      .select("id, starts_at, status, host:members!meetings_host_member_id_fkey(id, name), counts(winner_book_id, confirmed_at), options(position, book:books(id, title, author, cover_url), by:members!options_added_by_fkey(id, name))")
      .eq("club_id", clubId).neq("status", "cancelled").order("starts_at", { ascending: false }),
    sb.from("past_reads").select("read_on, added_by_hand, host:members!past_reads_hosted_by_fkey(id, name), book:books(id, title, author, cover_url)").eq("club_id", clubId),
  ]);
  const onShelf = new Set((shelf ?? []).map((r) => (r.book as unknown as Book).id));
  const hasNotes = (id: string) => onShelf.has(id) || id === readingBookId;
  const name = (m: { id: string; name: string } | null) => (m ? (m.id === meId ? "You" : m.name) : null);

  const months = new Map<string, HistMonth>();
  const month = (ym: string, sub: string) => {
    const key = `${ym}|${sub}`;
    let h = months.get(key);
    if (!h) {
      const [y, mo] = ym.split("-").map(Number);
      h = { key, ym, year: ym ? String(y) : "Earlier", label: ym ? new Date(y, mo - 1, 1).toLocaleDateString("en-US", { month: "long", year: "numeric" }) : "Before Book It", sub, books: [] };
      months.set(key, h);
    }
    return h;
  };

  const winners = new Set<string>();
  const key = (b: Book) => b.title.trim().toLowerCase();
  for (const m of (meetings ?? []) as unknown as {
    id: string; starts_at: string; host: { id: string; name: string } | null;
    counts: { winner_book_id: string | null; confirmed_at: string | null } | { winner_book_id: string | null; confirmed_at: string | null }[] | null;
    options: { position: number; book: Book; by: { id: string; name: string } | null }[];
  }[]) {
    if (!m.options.length) continue;
    const count = Array.isArray(m.counts) ? m.counts[0] : m.counts;
    const win = count?.confirmed_at ? count.winner_book_id : null;
    if (win) { winners.add(win); const w = m.options.find((o) => o.book.id === win); if (w) winners.add(key(w.book)); }
    const ym = fmt(m.starts_at, tz, { year: "numeric", month: "2-digit" }).split("/").reverse().join("-");
    const h = month(ym, win ? (m.host ? `${name(m.host)} hosted` : `${m.options.length} options`) : "Vote not counted yet");
    for (const o of [...m.options].sort((a, b) => (a.book.id === win ? -1 : b.book.id === win ? 1 : a.position - b.position))) {
      h.books.push({ ...o.book, by: name(o.by), picked: o.book.id === win, hand: false, notes: hasNotes(o.book.id) });
    }
  }
  // Shelf books no vote in the app picked: added by hand, or chosen another way.
  for (const r of (shelf ?? []) as unknown as { read_on: string | null; added_by_hand: boolean; host: { id: string; name: string } | null; book: Book }[]) {
    if (winners.has(r.book.id) || winners.has(key(r.book))) continue;
    const ym = r.read_on ? r.read_on.slice(0, 7) : "";
    const h = month(ym, r.added_by_hand ? "Added by hand" : r.host ? `${name(r.host)} hosted` : "Picked without a vote");
    if (h.books.some((b) => b.id === r.book.id)) continue;
    h.books.push({ ...r.book, by: null, picked: true, hand: true, notes: true });
  }
  return [...months.values()].sort((a, b) => (b.ym || "0").localeCompare(a.ym || "0"));
}
