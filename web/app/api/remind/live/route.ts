import { sendLiveNudges } from "@/lib/reminders";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

/**
 * The in-meeting nudge. Vercel's free plan runs cron once a day, so a Supabase cron job (pg_cron + pg_net)
 * calls this every 15 minutes, with "Authorization: Bearer $CRON_SECRET".
 */
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get("authorization") !== `Bearer ${secret}`) return new Response("Not found", { status: 404 });
  try {
    return Response.json(await sendLiveNudges());
  } catch (e) {
    console.error("live nudge:", e);
    const msg = e && typeof e === "object" && "message" in e ? String((e as { message: unknown }).message) : "failed";
    return Response.json({ error: msg }, { status: 500 });
  }
}
