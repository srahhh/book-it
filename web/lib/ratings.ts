import "server-only";
import { getServerSupabase } from "./supabase/server";

export type ClubRating = { average: number; n: number };

/** The club's average stars per book, and your own stars per book. */
export async function getRatings(clubId: string, meId: string) {
  const sb = (await getServerSupabase())!;
  const [club, mine] = await Promise.all([
    sb.rpc("club_ratings", { cid: clubId }),
    sb.from("ratings").select("book_id, stars").eq("member_id", meId),
  ]);
  const byBook = new Map<string, ClubRating>(
    ((club.data ?? []) as { book_id: string; average: number | string; n: number }[]).map((r) => [r.book_id, { average: Number(r.average), n: r.n }]),
  );
  const myStars = new Map<string, number>(((mine.data ?? []) as { book_id: string; stars: number }[]).map((r) => [r.book_id, r.stars]));
  return { byBook, myStars };
}
