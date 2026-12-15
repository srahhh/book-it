import "server-only";
import { getServerSupabase } from "./supabase/server";

export type OptionBook = {
  id: string;            // the option
  note: string | null;
  addedBy: string | null;
  addedByAvatar: string | null;
  book: {
    id: string; title: string; author: string | null; cover_url: string | null;
    pages: number | null; genre: string | null; description: string | null; source_url: string | null;
  };
};

/** The shortlist for a meeting, in the order options were added, and your own sealed ranking if any. */
export async function getShortlist(meetingId: string, meId: string) {
  const sb = (await getServerSupabase())!;
  const [opts, ballot, count] = await Promise.all([
    sb.from("options")
      .select("id, note, position, created_at, added_by:members(name, avatar_key), book:books(id, title, author, cover_url, pages, genre, description, source_url)")
      .eq("meeting_id", meetingId).order("position").order("created_at"),
    sb.from("ballots").select("ranking").eq("meeting_id", meetingId).eq("member_id", meId).maybeSingle(),
    sb.rpc("ballot_count", { mid: meetingId }),
  ]);
  const options = ((opts.data ?? []) as unknown as (Omit<OptionBook, "addedBy" | "addedByAvatar"> & { added_by: { name: string; avatar_key: string | null } | null })[])
    .map(({ added_by, ...o }) => ({ ...o, addedBy: added_by?.name ?? null, addedByAvatar: added_by?.avatar_key ?? null }));
  return {
    options: options as OptionBook[],
    myRanking: (ballot.data?.ranking as string[] | undefined) ?? null,
    ballots: (count.data as number | null) ?? 0,
  };
}

/**
 * Your ballot's order for the current shortlist: options you ranked keep their places; options added
 * since go to the bottom; removed ones drop out.
 */
export function ballotOrder(options: OptionBook[], ranking: string[] | null): OptionBook[] {
  if (!ranking) return options;
  const at = new Map(ranking.map((id, i) => [id, i]));
  return [...options].sort((a, b) => (at.get(a.id) ?? 1e6) - (at.get(b.id) ?? 1e6));
}

/** Whether your sealed ballot still covers exactly the current shortlist. */
export const ballotCurrent = (options: OptionBook[], ranking: string[] | null) =>
  !!ranking && ranking.length === options.length && options.every((o) => ranking.includes(o.id));

export type Round = {
  n: Record<string, number>;
  total: number;
  live: string[];
  out: string | null;
  win: string | null;
  tie: { books: string[]; votes: number; how: "back" | "draw"; round: number } | null;
};
export type CountState = { rounds: Round[]; shown: number; counted: boolean; confirmed: boolean };

/** The count for a meeting, as everyone watching sees it. */
export async function getCount(meetingId: string): Promise<CountState> {
  const sb = (await getServerSupabase())!;
  const { data } = await sb.from("counts").select("rounds, shown, counted_at, confirmed_at").eq("meeting_id", meetingId).maybeSingle();
  return toCount(data);
}

export const toCount = (row: { rounds?: unknown; shown?: number; counted_at?: string | null; confirmed_at?: string | null } | null): CountState => ({
  rounds: (row?.rounds as Round[] | undefined) ?? [],
  shown: row?.shown ?? 0,
  counted: !!row?.counted_at,
  confirmed: !!row?.confirmed_at,
});
