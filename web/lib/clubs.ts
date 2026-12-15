import "server-only";
import { cache } from "react";
import { getServerSupabase } from "./supabase/server";

export type MyClub = { memberId: string; clubId: string; name: string; needsYou: boolean };
export const MAX_CLUBS = 3;

/**
 * This device's clubs in the person's own order (primary first), each with whether it needs them:
 * its next meeting is booked and they haven't answered the RSVP, haven't ranked an open shortlist,
 * or said they're in without claiming something to bring.
 */
export const getMyClubs = cache(async (): Promise<MyClub[]> => {
  const sb = await getServerSupabase();
  if (!sb) return [];
  const { data: ms } = await sb.from("memberships")
    .select("sort_order, member:members!inner(id, left_at, club:clubs!inner(id, name))")
    .is("member.left_at", null).order("sort_order");
  const rows = ((ms ?? []) as unknown as { member: { id: string; club: { id: string; name: string } } }[])
    .map((r) => ({ memberId: r.member.id, clubId: r.member.club.id, name: r.member.club.name }));
  if (rows.length < 2) return rows.map((r) => ({ ...r, needsYou: false }));

  const mine = rows.map((r) => r.memberId);
  const { data: meetings } = await sb.from("meetings").select("id, club_id").in("club_id", rows.map((r) => r.clubId)).eq("status", "upcoming");
  const mids = (meetings ?? []).map((m) => m.id);
  if (!mids.length) return rows.map((r) => ({ ...r, needsYou: false }));
  const [{ data: rsvps }, { data: options }, { data: ballots }, { data: claims }, { data: counts }] = await Promise.all([
    sb.from("rsvps").select("meeting_id, member_id, answer").in("meeting_id", mids).in("member_id", mine),
    sb.from("options").select("meeting_id, book_id").in("meeting_id", mids),
    sb.from("ballots").select("meeting_id, member_id, ranking").in("meeting_id", mids).in("member_id", mine),
    sb.from("claims").select("meeting_id, member_id").in("meeting_id", mids).in("member_id", mine),
    sb.from("counts").select("meeting_id, confirmed_at").in("meeting_id", mids),
  ]);

  return rows.map((r) => {
    const m = (meetings ?? []).find((x) => x.club_id === r.clubId);
    if (!m) return { ...r, needsYou: false };
    const rsvp = (rsvps ?? []).find((x) => x.meeting_id === m.id && x.member_id === r.memberId);
    const opts = (options ?? []).filter((x) => x.meeting_id === m.id).map((x) => x.book_id as string);
    const ranking = ((ballots ?? []).find((x) => x.meeting_id === m.id && x.member_id === r.memberId)?.ranking ?? null) as string[] | null;
    const settled = !!(counts ?? []).find((x) => x.meeting_id === m.id)?.confirmed_at;
    const toRank = opts.length > 1 && !settled && !(ranking && ranking.length === opts.length && opts.every((o) => ranking.includes(o)));
    const toBring = rsvp?.answer === "in" && !(claims ?? []).some((x) => x.meeting_id === m.id && x.member_id === r.memberId);
    return { ...r, needsYou: !rsvp || toRank || toBring };
  });
});
