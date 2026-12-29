import { sendReadHeadsUp } from "@/lib/reminders";
import { getServerSupabase } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

/**
 * Called by the shortlist right after you mark a book as read: tells the host (push only).
 * The caller has to be signed in as the member who made the mark.
 */
export async function POST(req: Request) {
  const body = (await req.json().catch(() => null)) as { optionId?: string; memberId?: string } | null;
  const uuid = /^[0-9a-f-]{36}$/i;
  if (!body?.optionId || !body.memberId || !uuid.test(body.optionId) || !uuid.test(body.memberId)) return Response.json({ error: "bad request" }, { status: 400 });
  const sb = await getServerSupabase();
  if (!sb) return Response.json({ error: "not signed in" }, { status: 401 });
  const { data: mine } = await sb.rpc("my_member_ids");
  const ids = ((mine ?? []) as (string | { my_member_ids: string })[]).map((r) => (typeof r === "string" ? r : r.my_member_ids));
  if (!ids.includes(body.memberId)) return Response.json({ error: "not you" }, { status: 403 });
  try {
    return Response.json(await sendReadHeadsUp(body.optionId, body.memberId));
  } catch (e) {
    console.error("read heads-up:", e);
    return Response.json({ sent: 0 }, { status: 200 });
  }
}
