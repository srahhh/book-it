import { after } from "next/server";
import { fillMissingCovers } from "@/lib/covers";
import { AppBar } from "@/components/AppBar";
import { BookMeetingForm } from "@/components/home/BookMeetingForm";
import { BringCard } from "@/components/home/BringCard";
import { HostingOrder } from "@/components/home/HostingOrder";
import { LiveRefresh } from "@/components/home/LiveRefresh";
import { MeetingCard } from "@/components/home/MeetingCard";
import { OptionsCard } from "@/components/home/OptionsCard";
import { ReminderBanner } from "@/components/home/ReminderBanner";
import { SetupChecklist } from "@/components/home/SetupChecklist";
import { Landing } from "@/components/landing/Landing";
import { InviteCard } from "@/components/home/InviteCard";
import { RecentActivity, type ActivityNote } from "@/components/home/RecentActivity";
import { isSticker } from "@/components/notes/stickers";
import { getServerSupabase } from "@/lib/supabase/server";
import { getClubHome } from "@/lib/club";
import { getMyClubs } from "@/lib/clubs";
import { ClubTabs } from "@/components/ClubTabs";
import { InstallHint } from "@/components/home/InstallHint";
import { RemindHint } from "@/components/home/RemindHint";
import { daysAway, fmt, hasStarted, longDay, meetingPill, monthAfter, shortDay, timeOfDay } from "@/lib/dates";
import { getHomeDetails } from "@/lib/home";

export const dynamic = "force-dynamic";

export default async function Home() {
  // Books saved without a cover get another lookup after the page is sent (lib/covers.ts).
  after(() => fillMissingCovers().catch(() => {}));
  const home = await getClubHome();
  // Not in a club yet (a first visit to book-it.club): the landing page.
  if (!home) return <Landing />;
  const { club, me, hosts, memberCount, meeting, founder, hadMeetings } = home;
  const sb = (await getServerSupabase())!;
  const [d, clubs, recent] = await Promise.all([
    getHomeDetails(club.id, meeting?.id ?? null, me.id),
    getMyClubs(),
    sb.from("notes").select("id, book_id, kind, page, text, tags, member_id, member:members!notes_member_id_fkey(name, avatar_key)")
      .eq("club_id", club.id).order("created_at", { ascending: false }).limit(200),
  ]);
  const host = meeting ? hosts.find((h) => h.id === meeting.host_member_id) : undefined;
  const tz = club.timezone;
  const hostList = hosts.map((h) => ({ id: h.id, name: h.name, isMe: h.id === me.id }));

  // Once it starts, the meeting is "happening now" and Home asks for the next date.
  // (Once its day is over, getClubHome has marked it done, and Home shows "Nothing on the calendar".)
  const now = meeting ? hasStarted(meeting.starts_at) : false;

  // Recent activity: the book being read (or the official pick), then the shelf.
  const nowBook = meeting ? (meeting.book ?? d.official) : null;
  const notes: ActivityNote[] = ((recent.data ?? []) as unknown as {
    id: string; book_id: string; kind: "insight" | "quote"; page: number | null; text: string; tags: string[] | null; member_id: string;
    member: { name: string; avatar_key: string | null } | null;
  }[]).map((n) => ({
    id: n.id, bookId: n.book_id, kind: n.kind, page: n.page, text: n.text, tags: (n.tags ?? []).filter(isSticker),
    author: n.member?.name ?? "Someone", avatar: n.member?.avatar_key ?? null, mine: n.member_id === me.id,
  }));
  const activityBooks = [
    ...(nowBook ? [{ book: nowBook, tag: "Reading now" }] : []),
    ...d.shelf.filter((b) => b.id !== nowBook?.id).map((b) => ({ book: b, tag: "We read" })),
  ];
  const eve = !!meeting && !now && daysAway(meeting.starts_at, tz) === 1;
  const { data: myRating } = nowBook && eve
    ? await sb.from("ratings").select("stars").eq("member_id", me.id).eq("book_id", nowBook.id).maybeSingle()
    : { data: null };
  const setup = founder && !hadMeetings;

  let hero: React.ReactNode;
  if (meeting) {
    const hostIsMe = host?.id === me.id;
    const place = meeting.place || (host ? (hostIsMe ? "your place" : `${host.name}’s place`) : "a place to be decided");
    const placeForOthers = meeting.place || (host ? `${host.name}’s place` : "");
    // The book set on the meeting, or else the official pick, which everyone starts reading right away.
    const rb = meeting.book ?? d.official;
    const reading = rb ? `Reading ${rb.title}${rb.author ? ` by ${rb.author}` : ""}.` : "";
    const book = reading
      || (meeting.decide_together ? "You’ll pick the first book together."
        : !hadMeetings ? "First book to be decided. Pick it now or together at the meeting." : "Book to be decided.");
    hero = (
      <MeetingCard
        meetingId={meeting.id}
        memberId={me.id}
        mode={now ? "now" : "upcoming"}
        pill={now ? "Tonight" : eve ? "Tomorrow" : meetingPill(meeting.starts_at, meeting.created_at, tz)}
        day={shortDay(meeting.starts_at, tz)}
        det={`${timeOfDay(meeting.starts_at, tz)} at ${place}. ${book}`}
        cover={(meeting.book ?? d.official) ? { title: (meeting.book ?? d.official)!.title, src: (meeting.book ?? d.official)!.cover_url } : null}
        rsvp={d.rsvp}
        details={`Next book club: ${longDay(meeting.starts_at, tz)}, ${timeOfDay(meeting.starts_at, tz)}${placeForOthers ? ` at ${placeForOthers}` : ""}.${reading ? ` ${reading}` : ""}`}
        linkPath={`/join/${club.link_token}?from=${me.id}`}
        notesHref={(meeting.book ?? d.official) ? `/notes?book=${(meeting.book ?? d.official)!.id}&from=home` : null}
        edit={{
          date: fmt(meeting.starts_at, tz, { year: "numeric", month: "2-digit", day: "2-digit" }).replace(/(\d+)\/(\d+)\/(\d+)/, "$3-$1-$2"),
          time: fmt(meeting.starts_at, tz, { hour: "2-digit", minute: "2-digit", hourCycle: "h23" }),
          place: meeting.place,
          placeHint: host ? `${hostIsMe ? "Your" : `${host.name}’s`} place` : "",
        }}
      />
    );
  } else {
    hero = <BookMeetingForm clubId={club.id} first={!hadMeetings} hosts={hostList} />;
  }

  return (
    <main className="wide full home">
      <AppBar avatarKey={me.avatar_key} name={me.name} className="appbar--me" />
      <ClubTabs clubs={clubs} currentId={club.id} />
      {meeting ? <LiveRefresh meetingId={meeting.id} /> : null}
      <div className="cols">
        <div className="col lead">
          {setup ? <SetupChecklist
            club={club}
            memberCount={memberCount}
            meId={me.id}
            meeting={meeting ? { id: meeting.id, hasBook: !!meeting.book, decideTogether: meeting.decide_together } : null}
          /> : null}
          {/* The next host is whoever follows tonight's host. */}
          {meeting && now ? <ReminderBanner clubId={club.id} hosts={hostList.slice(1).concat(hostList.slice(0, 1))} /> : null}
          {hero}
          {!setup && memberCount >= 2 && memberCount <= 4 ? (
            <InviteCard clubName={club.name} linkPath={`/join/${club.link_token}?from=${me.id}`}
              members={hosts.map((h) => ({ name: h.name, avatar: h.avatar_key }))} />
          ) : null}
          <InstallHint />
          <RemindHint />
        </div>
        <div className="col side">
          <HostingOrder hosts={hosts} me={me} club={club} meeting={meeting} />
          {meeting ? <BringCard claims={d.claims} meId={me.id} /> : null}
        </div>
        <OptionsCard
          booked={!!meeting}
          month={meeting ? monthAfter(meeting.starts_at, tz) : ""}
          day={meeting ? longDay(meeting.starts_at, tz) : ""}
          hostName={host ? (host.id === me.id ? "You" : host.name) : "The host"}
          options={d.options}
          ranked={d.ranked}
          official={d.official}
        />
      </div>
      <RecentActivity books={activityBooks} notes={notes} now={nowBook} eve={eve}
        rate={nowBook ? { clubId: club.id, memberId: me.id, mine: (myRating as { stars: number } | null)?.stars ?? 0 } : null} />
    </main>
  );
}
