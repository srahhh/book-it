import { getServerSupabase } from "@/lib/supabase/server";

/** Add to calendar: the meeting as an .ics file, with a reminder the day before. */
export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const sb = await getServerSupabase();
  if (!sb || !/^[0-9a-f-]{36}$/i.test(id)) return new Response("Not found", { status: 404 });
  const { data } = await sb
    .from("meetings")
    .select("id, starts_at, place, club:clubs(name), host:members!meetings_host_member_id_fkey(name), book:books(title, author)")
    .eq("id", id).maybeSingle();
  if (!data) return new Response("Not found", { status: 404 }); // not a member, or no such meeting

  const m = data as unknown as {
    id: string; starts_at: string; place: string;
    club: { name: string } | null; host: { name: string } | null; book: { title: string; author: string | null } | null;
  };
  const stamp = (d: Date) => d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
  const esc = (s: string) => s.replace(/\\/g, "\\\\").replace(/;/g, "\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");
  const start = new Date(m.starts_at);
  const end = new Date(start.getTime() + 3 * 3600 * 1000);
  const where = m.place || (m.host ? `${m.host.name}’s place` : "");
  const book = m.book ? `Reading ${m.book.title}${m.book.author ? ` by ${m.book.author}` : ""}.` : "";
  // The address the person used (behind Vercel's proxy, or a dev server listening on 0.0.0.0).
  const host = req.headers.get("x-forwarded-host") ?? req.headers.get("host") ?? new URL(req.url).host;
  const proto = req.headers.get("x-forwarded-proto") ?? new URL(req.url).protocol.replace(":", "");
  const origin = `${proto}://${host}`;
  // Lines over 75 octets should be folded; ours stay short except DESCRIPTION, which calendar apps accept.
  const ics = [
    "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Book It//EN", "CALSCALE:GREGORIAN", "METHOD:PUBLISH",
    "BEGIN:VEVENT",
    `UID:${m.id}@book-it`,
    `DTSTAMP:${stamp(new Date())}`,
    `DTSTART:${stamp(start)}`,
    `DTEND:${stamp(end)}`,
    `SUMMARY:${esc(m.club?.name ?? "Book club")}`,
    where ? `LOCATION:${esc(where)}` : "",
    `DESCRIPTION:${esc([book, `Details: ${origin}/`].filter(Boolean).join("\n"))}`,
    `URL:${origin}/`,
    "BEGIN:VALARM", "ACTION:DISPLAY", `DESCRIPTION:${esc(`${m.club?.name ?? "Book club"} is tomorrow`)}`, "TRIGGER:-P1D", "END:VALARM",
    "END:VEVENT", "END:VCALENDAR", "",
  ].filter((l, i, a) => l !== "" || i === a.length - 1).join("\r\n");

  return new Response(ics, {
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      "Content-Disposition": 'inline; filename="book-club.ics"',
      "Cache-Control": "private, no-store",
    },
  });
}
