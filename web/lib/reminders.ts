import "server-only";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import webpush from "web-push";
import { shortDay, timeOfDay } from "./dates";

export type Kind = "week" | "day" | "live";

/** Whole days from today to the meeting's day, both as calendars read in the club's timezone. */
export function daysUntil(startsAt: string, tz: string, now = new Date()): number {
  const day = (d: Date) => {
    const [y, m, dd] = new Intl.DateTimeFormat("en-CA", { timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit" }).format(d).split("-").map(Number);
    return Date.UTC(y, m - 1, dd);
  };
  return Math.round((day(new Date(startsAt)) - day(now)) / 86400000);
}

export const kindFor = (days: number): Kind | null => (days === 7 ? "week" : days === 1 ? "day" : null);

/** The notification itself: "Salon is tomorrow" / "Fri, Jan 15 at 6:00 pm at Bea's place. Reading Piranesi." */
export function message(m: { id: string; club_id: string; starts_at: string; place: string; club: string; tz: string; host: string | null; book: string | null }, kind: Kind) {
  const where = m.place ? ` at ${m.place}` : m.host ? ` at ${m.host}’s` : "";
  return {
    title: kind === "day" ? `${m.club} is tomorrow` : `${m.club} is a week away`,
    body: `${shortDay(m.starts_at, m.tz)} at ${timeOfDay(m.starts_at, m.tz)}${where}.${m.book ? ` Reading ${m.book}.` : ""}`,
    url: `/switch?club=${m.club_id}`,
    tag: `meeting-${m.id}-${kind}`,
  };
}

type Row = {
  id: string; club_id: string; starts_at: string; place: string;
  club: { name: string; timezone: string } | null; host: { name: string } | null; book: { title: string } | null;
};

/**
 * Send today's reminders. Runs once a day: a meeting exactly 7 days away gets "a week before",
 * 1 day away "the day before", for each person who chose that reminder, is in the club, and hasn't
 * said they're out. Each (meeting, person, kind) is logged first, so a rerun never sends it twice.
 * Subscriptions the push service says are gone get deleted.
 */
export async function sendReminders(now = new Date()) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL, key = process.env.SUPABASE_SECRET_KEY;
  const pub = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY, priv = process.env.VAPID_PRIVATE_KEY;
  if (!url || !key || !pub || !priv) throw new Error("Reminders aren't set up: missing SUPABASE_SECRET_KEY or VAPID keys.");
  webpush.setVapidDetails("https://book-it-neon.vercel.app", pub, priv);
  const sb = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });

  const soon = new Date(now.getTime() + 8 * 86400000).toISOString();
  const { data, error } = await sb.from("meetings")
    .select("id, club_id, starts_at, place, club:clubs(name, timezone), host:members!meetings_host_member_id_fkey(name), book:books(title)")
    .eq("status", "upcoming").gt("starts_at", now.toISOString()).lt("starts_at", soon);
  if (error) throw error;

  const tally = { meetings: 0, people: 0, sent: 0, failed: 0, removed: 0 };
  for (const m of (data ?? []) as unknown as Row[]) {
    const tz = m.club?.timezone ?? "America/Los_Angeles";
    const kind = kindFor(daysUntil(m.starts_at, tz, now));
    if (!kind) continue;
    tally.meetings++;

    const { data: members } = await sb.from("members").select("id").eq("club_id", m.club_id).is("left_at", null);
    const memberIds = (members ?? []).map((x) => x.id as string);
    if (!memberIds.length) continue;
    const [{ data: ships }, { data: rsvps }] = await Promise.all([
      sb.from("memberships").select("person_id, member_id").in("member_id", memberIds),
      sb.from("rsvps").select("member_id, answer").eq("meeting_id", m.id),
    ]);
    const out = new Set((rsvps ?? []).filter((r) => r.answer === "out").map((r) => r.member_id as string));
    const people = [...new Set((ships ?? []).filter((s) => !out.has(s.member_id as string)).map((s) => s.person_id as string))];
    if (!people.length) continue;
    const [{ data: settings }, { data: subs }] = await Promise.all([
      sb.from("person_settings").select("person_id, remind").in("person_id", people),
      sb.from("push_subscriptions").select("endpoint, person_id, p256dh, auth").in("person_id", people),
    ]);
    const wants = new Set((settings ?? []).filter((s) => (s.remind as string[]).includes(kind)).map((s) => s.person_id as string));
    const msg = JSON.stringify(message({ ...m, club: m.club?.name ?? "Book club", tz, host: m.host?.name ?? null, book: m.book?.title ?? null }, kind));

    for (const person of wants) {
      const mine = (subs ?? []).filter((s) => s.person_id === person);
      if (!mine.length) continue;
      // Log first: if this person already got it (an earlier run), skip.
      const { error: dup } = await sb.from("reminders_sent").insert({ meeting_id: m.id, person_id: person, kind });
      if (dup) continue;
      tally.people++;
      for (const s of mine) {
        try {
          await webpush.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, msg, { TTL: 12 * 3600, urgency: "normal" });
          tally.sent++;
        } catch (e) {
          const code = (e as { statusCode?: number }).statusCode;
          if (code === 404 || code === 410) { await sb.from("push_subscriptions").delete().eq("endpoint", s.endpoint); tally.removed++; }
          else tally.failed++;
        }
      }
    }
  }
  return tally;
}

/** What's still open an hour in: "date", "book" or both. Nothing open, no nudge. */
export function liveMessage(m: { id: string; club_id: string; club: string }, open: { date: boolean; book: boolean }) {
  if (!open.date && !open.book) return null;
  const title = open.date && open.book ? `${m.club}: plan the next one` : open.date ? `${m.club}: set the next date` : `${m.club}: pick the next book`;
  const body = open.date && open.book ? "While you’re all together, book the next date and host, and pick the next book."
    : open.date ? "While you’re all together, pick the next date and host."
    : "While you’re all together, count the votes and make the next book official.";
  // Booking happens on Home; the count on Vote.
  return { title, body, url: `/switch?club=${m.club_id}&to=${open.date ? "/" : "/vote"}`, tag: `meeting-${m.id}-live` };
}

/**
 * The in-meeting nudge. Runs every 15 minutes (Supabase cron, see app/api/remind/live): a meeting that
 * started 1 to 3 hours ago and is still the club's upcoming one (so the next date isn't booked), or whose
 * vote isn't official yet, gets one notification to each person there: in the club, hasn't said they're
 * out, has notifications on and at least one reminder chosen. Logged as "live", so it's sent once.
 */
export async function sendLiveNudges(now = new Date()) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL, key = process.env.SUPABASE_SECRET_KEY;
  const pub = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY, priv = process.env.VAPID_PRIVATE_KEY;
  if (!url || !key || !pub || !priv) throw new Error("Reminders aren't set up: missing SUPABASE_SECRET_KEY or VAPID keys.");
  webpush.setVapidDetails("https://book-it-neon.vercel.app", pub, priv);
  const sb = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });

  const from = new Date(now.getTime() - 3 * 3600000).toISOString(), to = new Date(now.getTime() - 3600000).toISOString();
  const { data, error } = await sb.from("meetings")
    .select("id, club_id, club:clubs(name), counts(confirmed_at)")
    .eq("status", "upcoming").gte("starts_at", from).lte("starts_at", to);
  if (error) throw error;

  const tally = { meetings: 0, people: 0, sent: 0, failed: 0, removed: 0 };
  for (const m of (data ?? []) as unknown as { id: string; club_id: string; club: { name: string } | null; counts: { confirmed_at: string | null } | { confirmed_at: string | null }[] | null }[]) {
    const count = Array.isArray(m.counts) ? m.counts[0] : m.counts;
    // Still upcoming means the next date isn't booked (booking it closes this one).
    const msg = liveMessage({ id: m.id, club_id: m.club_id, club: m.club?.name ?? "Book club" }, { date: true, book: !count?.confirmed_at });
    if (!msg) continue;
    tally.meetings++;
    const r = await pushTo(sb, m.id, m.club_id, "live", JSON.stringify(msg), (remind) => remind.length > 0, 2 * 3600);
    for (const k of Object.keys(r) as (keyof typeof r)[]) tally[k] += r[k];
  }
  return tally;
}

/** Send one message about a meeting to each person in its club who hasn't said they're out and wants it; log first so it goes once. */
async function pushTo(sb: SupabaseClient, meetingId: string, clubId: string, kind: Kind, msg: string, wants: (remind: string[]) => boolean, ttl: number) {
  const t = { people: 0, sent: 0, failed: 0, removed: 0 };
  const { data: members } = await sb.from("members").select("id").eq("club_id", clubId).is("left_at", null);
  const memberIds = ((members ?? []) as { id: string }[]).map((x) => x.id);
  if (!memberIds.length) return t;
  const [{ data: ships }, { data: rsvps }] = await Promise.all([
    sb.from("memberships").select("person_id, member_id").in("member_id", memberIds),
    sb.from("rsvps").select("member_id, answer").eq("meeting_id", meetingId),
  ]);
  const out = new Set(((rsvps ?? []) as { member_id: string; answer: string }[]).filter((r) => r.answer === "out").map((r) => r.member_id));
  const people = [...new Set(((ships ?? []) as { person_id: string; member_id: string }[]).filter((s) => !out.has(s.member_id)).map((s) => s.person_id))];
  if (!people.length) return t;
  const [{ data: settings }, { data: subs }] = await Promise.all([
    sb.from("person_settings").select("person_id, remind").in("person_id", people),
    sb.from("push_subscriptions").select("endpoint, person_id, p256dh, auth").in("person_id", people),
  ]);
  const yes = ((settings ?? []) as { person_id: string; remind: string[] }[]).filter((s) => wants(s.remind)).map((s) => s.person_id);
  const allSubs = (subs ?? []) as { endpoint: string; person_id: string; p256dh: string; auth: string }[];
  for (const person of yes) {
    const mine = allSubs.filter((s) => s.person_id === person);
    if (!mine.length) continue;
    const { error: dup } = await sb.from("reminders_sent").insert({ meeting_id: meetingId, person_id: person, kind });
    if (dup) continue;
    t.people++;
    for (const s of mine) {
      try {
        await webpush.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, msg, { TTL: ttl, urgency: "high" });
        t.sent++;
      } catch (e) {
        const code = (e as { statusCode?: number }).statusCode;
        if (code === 404 || code === 410) { await sb.from("push_subscriptions").delete().eq("endpoint", s.endpoint); t.removed++; }
        else t.failed++;
      }
    }
  }
  return t;
}

/**
 * "Jo has already read James": when someone marks a book on the shortlist as read, the host hears about it
 * (only the host), in case they'd rather swap it before the vote. Sent once, right after the mark is saved:
 * the mark has to be under two minutes old. Goes to the host whether or not they chose meeting reminders,
 * as long as notifications are on for one of their devices.
 */
export async function sendReadHeadsUp(optionId: string, memberId: string) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL, key = process.env.SUPABASE_SECRET_KEY;
  const pub = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY, priv = process.env.VAPID_PRIVATE_KEY;
  if (!url || !key || !pub || !priv) return { sent: 0, skipped: "not set up" };
  webpush.setVapidDetails("https://book-it-neon.vercel.app", pub, priv);
  const sb = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });

  const { data: mark } = await sb.from("option_reads").select("created_at").eq("option_id", optionId).eq("member_id", memberId).maybeSingle();
  if (!mark || Date.now() - new Date(mark.created_at as string).getTime() > 2 * 60000) return { sent: 0, skipped: "no fresh mark" };
  const { data: opt } = await sb.from("options")
    .select("book:books(title), meeting:meetings(club_id, host_member_id, status)").eq("id", optionId).maybeSingle();
  const o = opt as unknown as { book: { title: string } | null; meeting: { club_id: string; host_member_id: string | null; status: string } | null } | null;
  const hostId = o?.meeting?.host_member_id;
  if (!o?.meeting || !hostId || hostId === memberId || o.meeting.status !== "upcoming") return { sent: 0, skipped: "no host to tell" };
  const [{ data: reader }, { data: ship }] = await Promise.all([
    sb.from("members").select("name").eq("id", memberId).maybeSingle(),
    sb.from("memberships").select("person_id").eq("member_id", hostId).maybeSingle(),
  ]);
  if (!ship) return { sent: 0, skipped: "host has no person" };
  const { data: subs } = await sb.from("push_subscriptions").select("endpoint, p256dh, auth").eq("person_id", ship.person_id);
  const title = o.book?.title ?? "a book on your shortlist";
  const msg = JSON.stringify({
    title: `${reader?.name ?? "Someone"} has already read ${title}`,
    body: "In case you’d rather swap it for another option before the vote.",
    url: `/switch?club=${o.meeting.club_id}&to=/vote`,
    tag: `read-${optionId}-${memberId}`,
  });
  let sent = 0;
  for (const s of (subs ?? []) as { endpoint: string; p256dh: string; auth: string }[]) {
    try { await webpush.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, msg, { TTL: 24 * 3600, urgency: "normal" }); sent++; }
    catch (e) {
      const code = (e as { statusCode?: number }).statusCode;
      if (code === 404 || code === 410) await sb.from("push_subscriptions").delete().eq("endpoint", s.endpoint);
    }
  }
  return { sent };
}
