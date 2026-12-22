import { fillMissingCovers } from "@/lib/covers";
import { sendReminders } from "@/lib/reminders";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

/** Vercel Cron calls this once a day (vercel.json), with "Authorization: Bearer $CRON_SECRET". */
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get("authorization") !== `Bearer ${secret}`) return new Response("Not found", { status: 404 });
  try {
    const reminders = await sendReminders();
    const covers = await fillMissingCovers(25).catch(() => null);
    return Response.json({ ...reminders, covers });
  } catch (e) {
    console.error("reminders:", e);
    // Supabase errors are plain objects with a message, not Error instances.
    const msg = e && typeof e === "object" && "message" in e ? String((e as { message: unknown }).message) : "failed";
    return Response.json({ error: msg }, { status: 500 });
  }
}
