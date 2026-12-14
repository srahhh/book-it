import "server-only";
import { getServerSupabase } from "./supabase/server";

export type Invite = {
  club_id: string;
  name: string;
  description: string;
  timezone: string;
  member_count: number;
  full: boolean;
  inviter: string | null;
  meeting: {
    starts_at: string;
    place: string;
    host: string | null;
    book: { title: string; author: string | null } | null;
    decide_together: boolean;
  } | null;
  already_member: boolean;
  my_club_count: number;
};

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** The invite behind a club link, or null when the link doesn't work (never existed, or was reset). */
export async function getInvite(token: string, from?: string): Promise<Invite | null> {
  const sb = await getServerSupabase();
  if (!sb || !/^[\w-]{6,64}$/.test(token)) return null;
  const { data, error } = await sb.rpc("get_invite", { token, from_member: from && UUID.test(from) ? from : null });
  if (error) throw error;
  return (data as Invite | null) ?? null;
}
