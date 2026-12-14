import "server-only";
import { cookies } from "next/headers";
import { cache } from "react";
import { getServerSupabase } from "./supabase/server";

export type Member = { id: string; name: string; avatar_key: string | null; hosting_position: number | null };
export type Club = { id: string; name: string; description: string; link_token: string; timezone: string; link_shared_at: string | null };
export type Meeting = {
  id: string;
  starts_at: string;
  created_at: string;
  place: string;
  status: string;
  host_member_id: string | null;
  decide_together: boolean;
  book: Book | null;
};
export type Book = { id: string; title: string; author: string | null; cover_url: string | null };

export type ClubHome = {
  club: Club;
  me: Member;
  /** Current members, in hosting order starting with whoever hosts next. */
  hosts: Member[];
  memberCount: number;
  meeting: Meeting | null;
  /** Whether this device's member started the club (the getting-started checklist is theirs). */
  founder: boolean;
  /** Whether the club has held a meeting before (then "Nothing on the calendar" rather than "Book your first meeting"). */
  hadMeetings: boolean;
};

/**
 * Everything Home needs for this device's current club (the last one joined, else memberships sort_order 1),
 * or null when the device isn't in a club yet. Cached per request, so the layout and page share it.
 */
export const getClubHome = cache(async (): Promise<ClubHome | null> => {
  const sb = await getServerSupabase();
  if (!sb) return null;
  const { data: claims } = await sb.auth.getClaims();
  if (!claims?.claims) return null;

  const { data: ms } = await sb
    .from("memberships")
    .select("sort_order, member:members!inner(id, name, avatar_key, hosting_position, left_at, club:clubs!inner(id, name, description, link_token, timezone, link_shared_at))")
    .is("member.left_at", null)
    .order("sort_order");
  // Home opens on the club picked last (set after joining); otherwise the first in your order.
  const want = (await cookies()).get("bookit-club")?.value;
  const rows = (ms ?? []) as unknown as { member: Member & { club: Club } }[];
  const row = rows.find((r) => r.member.club.id === want) ?? rows[0];
  if (!row) return null;
  const { club, ...me } = row.member;

  // A meeting whose day has ended is marked done here, and its book goes on the shelf.
  await sb.rpc("settle_club", { cid: club.id });

  const [{ data: members }, { data: meetings }] = await Promise.all([
    sb.from("members").select("id, name, avatar_key, hosting_position, joined_at, left_at").eq("club_id", club.id)
      .order("hosting_position", { ascending: true, nullsFirst: false }).order("joined_at"),
    sb.from("meetings")
      .select("id, starts_at, created_at, place, status, host_member_id, decide_together, book:books(id, title, author, cover_url)")
      .eq("club_id", club.id).in("status", ["upcoming", "done"])
      .order("starts_at", { ascending: false }).limit(5),
  ]);

  // Everyone who ever joined (to find the founder); current members, in hosting order, for the rest.
  type Row = Member & { joined_at: string; left_at: string | null };
  const everyone = (members ?? []) as Row[];
  const founderId = [...everyone].sort((a, b) => a.joined_at.localeCompare(b.joined_at))[0]?.id;
  const all: Member[] = everyone.filter((m) => !m.left_at)
    .map(({ id, name, avatar_key, hosting_position }) => ({ id, name, avatar_key, hosting_position }));
  const list = (meetings ?? []) as unknown as Meeting[];
  const meeting = list.find((m) => m.status === "upcoming") ?? null;
  const lastDone = list.find((m) => m.status === "done") ?? null;

  // Hosting order starts with the upcoming meeting's host; with nothing booked, with whoever comes
  // after the last meeting's host (brief: "the next host is the member after the last meeting's host").
  let start = 0;
  if (meeting?.host_member_id) start = Math.max(0, all.findIndex((m) => m.id === meeting.host_member_id));
  else if (lastDone?.host_member_id) {
    const i = all.findIndex((m) => m.id === lastDone.host_member_id);
    start = i < 0 ? 0 : (i + 1) % all.length;
  }
  const hosts = all.slice(start).concat(all.slice(0, start));

  return { club, me, hosts, memberCount: all.length, meeting, founder: founderId === me.id, hadMeetings: !!lastDone };
});
