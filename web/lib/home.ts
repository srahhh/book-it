import "server-only";
import type { Book } from "./club";
import { getServerSupabase } from "./supabase/server";

export type Rsvp = "in" | "maybe" | "out";
export type ShelfBook = Book & { readOn: string | null; added: string };
export type HomeDetails = {
  rsvp: { mine: Rsvp | null; inCount: number };
  options: Book[];
  ranked: boolean;
  official: Book | null;
  claims: { memberId: string; name: string }[];
  shelf: ShelfBook[];
};

const BOOK = "id, title, author, cover_url";

/** The rest of Home: RSVPs, book options, the bring list and the shelf. */
export async function getHomeDetails(clubId: string, meetingId: string | null, meId: string): Promise<HomeDetails> {
  const sb = (await getServerSupabase())!;
  const none = { data: null };
  const [rsvps, options, ballot, count, claims, shelf] = await Promise.all([
    meetingId ? sb.from("rsvps").select("member_id, answer").eq("meeting_id", meetingId) : none,
    meetingId ? sb.from("options").select(`id, position, created_at, book:books(${BOOK})`).eq("meeting_id", meetingId).order("position").order("created_at") : none,
    meetingId ? sb.from("ballots").select("ranking").eq("meeting_id", meetingId).eq("member_id", meId).maybeSingle() : none,
    meetingId ? sb.from("counts").select(`confirmed_at, winner:books(${BOOK})`).eq("meeting_id", meetingId).maybeSingle() : none,
    meetingId ? sb.from("claims").select("member_id, updated_at, member:members(name)").eq("meeting_id", meetingId).order("updated_at") : none,
    sb.from("past_reads").select(`read_on, created_at, book:books(${BOOK})`).eq("club_id", clubId),
  ]);

  const opts = (options.data ?? []) as unknown as { id: string; book: Book }[];
  const ranking = (ballot.data as { ranking: string[] } | null)?.ranking ?? null;
  const r = (rsvps.data ?? []) as { member_id: string; answer: Rsvp }[];
  const c = count.data as { confirmed_at: string | null; winner: Book | null } | null;
  const shelfRows = (shelf.data ?? []) as unknown as { read_on: string | null; created_at: string; book: Book }[];
  return {
    rsvp: { mine: r.find((x) => x.member_id === meId)?.answer ?? null, inCount: r.filter((x) => x.answer === "in").length },
    options: opts.map((o) => o.book),
    // Ranked only if your ballot covers today's shortlist (options added since go to the bottom; re-rank).
    ranked: !!ranking && ranking.length === opts.length && opts.every((o) => ranking.includes(o.id)),
    official: c?.confirmed_at ? c.winner : null,
    claims: ((claims.data ?? []) as unknown as { member_id: string; member: { name: string } | null }[])
      .map((x) => ({ memberId: x.member_id, name: x.member?.name ?? "Someone" })),
    // Most recent first by the month read; books with no month go last, newest added first.
    shelf: shelfRows.map((x) => ({ ...x.book, readOn: x.read_on, added: x.created_at }))
      .sort((a, b) => (a.readOn ? 0 : 1) - (b.readOn ? 0 : 1) || (b.readOn ?? b.added).localeCompare(a.readOn ?? a.added)),
  };
}
