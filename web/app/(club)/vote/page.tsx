import { redirect } from "next/navigation";
import { MEET_PARTS, Toggle } from "@/components/Toggle";
import { Button } from "@/components/Button";
import { Card } from "@/components/Card";
import { Gate } from "@/components/Gate";
import { AddOption } from "@/components/vote/AddOption";
import { BookCard } from "@/components/vote/BookCard";
import { JumpTo } from "@/components/vote/JumpTo";
import { ShareShortlist } from "@/components/vote/ShareShortlist";
import { getClubHome } from "@/lib/club";
import { getServerSupabase } from "@/lib/supabase/server";
import type { Talk } from "@/components/vote/OptionTalk";
import { monthAfter, shortDay, timeOfDay } from "@/lib/dates";
import { ballotCurrent, getCount, getShortlist } from "@/lib/vote";

export const metadata = { title: "Meet · Book It" };
export const dynamic = "force-dynamic";
const MAX = 10;

/** The shortlist: the host's picks for next month's book, to explore and then rank. */
export default async function ShortlistPage({ searchParams }: { searchParams: Promise<{ book?: string }> }) {
  const { book: jumpTo } = await searchParams;
  const home = await getClubHome();
  if (!home) redirect("/start");
  const { club, me, meeting, hosts } = home;
  if (!meeting) {
    return <Gate title="Book the next meeting first" text="Book options and the bring list belong to a meeting." href="/" label="Go to home" art="calendar" />;
  }
  const where = `${shortDay(meeting.starts_at, club.timezone)} at ${timeOfDay(meeting.starts_at, club.timezone)}${meeting.place ? `, ${meeting.place}` : ""}`;
  const host = hosts.find((h) => h.id === meeting.host_member_id) ?? null;
  const isHost = host?.id === me.id;
  const [{ options, myRanking }, count] = await Promise.all([getShortlist(meeting.id, me.id), getCount(meeting.id)]);
  const month = monthAfter(meeting.starts_at, club.timezone);
  // Who's read each option, and the comments on it.
  const ids = options.map((o) => o.id);
  const sb = (await getServerSupabase())!;
  const [reads, comments] = ids.length ? await Promise.all([
    sb.from("option_reads").select("option_id, member_id, member:members(name)").in("option_id", ids).order("created_at"),
    sb.from("option_comments").select("id, option_id, member_id, text, member:members(name, avatar_key)").in("option_id", ids).order("created_at"),
  ]) : [{ data: [] }, { data: [] }];
  const talkFor = (id: string): Talk => ({
    readers: ((reads.data ?? []) as unknown as { option_id: string; member_id: string; member: { name: string } | null }[])
      .filter((r) => r.option_id === id).map((r) => ({ memberId: r.member_id, name: r.member?.name ?? "Someone" })),
    comments: ((comments.data ?? []) as unknown as { id: string; option_id: string; member_id: string; text: string; member: { name: string; avatar_key: string | null } | null }[])
      .filter((c) => c.option_id === id).map((c) => ({ id: c.id, memberId: c.member_id, name: c.member?.name ?? "Someone", avatar: c.member?.avatar_key ?? null, text: c.text })),
  });
  // Once the count is official the shortlist is settled: no adding, removing or ranking.
  const settled = count.confirmed;
  const winner = settled ? options.find((o) => o.id === count.rounds.at(-1)?.win) : undefined;
  const n = options.length;
  const ranked = ballotCurrent(options, myRanking);

  const countQ = n > 1 ? (
    <div className="countq">
      <p className="label label--ink">Are all votes in?</p>
      <Button href="/vote/count" variant="highlight">{count.counted ? "Back to the count" : "Open the count"}</Button>
    </div>
  ) : null;

  return (
    <main className="wide tabpage">
      <div className="stack">
        <p className="mono">{where}</p>
        <h1>Meet</h1>
        <p>The vote for {month}’s book, and who’s bringing what.</p>
      </div>
      <Toggle label="Meet" items={MEET_PARTS} current="vote" />
      <div className="stack">
        <p className="mono">{isHost ? "Your" : host ? `${host.name}’s` : "The"} picks for {month}</p>
        <h2 className="sech">The shortlist</h2>
        <p>{n ? "Explore these options, then rank the ones you’d most want to read."
          : isHost ? "Nothing here yet. Add a few options for the club to rank."
          : `Nothing here yet. ${host ? `${host.name} is hosting and` : "The host"} usually adds a few before the meeting.`}</p>
      </div>
      {settled ? (
        <Card className="stack" aria-labelledby="pick-h">
          <span className="pill pill--yellow">Official</span>
          <h2 id="pick-h">{winner ? `${winner.book.title} is ${month}’s book` : `${month}’s book is picked`}</h2>
          <Button href="/vote/count" variant="secondary" className="self-start">See the count</Button>
        </Card>
      ) : count.counted ? (
        <Card className="stack" aria-labelledby="live-h">
          <h2 id="live-h">The count is under way</h2>
          <p className="small">Follow along as the votes are counted.</p>
          <Button href="/vote/count" variant="highlight" className="self-start">Watch the count</Button>
        </Card>
      ) : null}
      {n ? null : <div className="illo" style={{ backgroundImage: "url(/assets/illo/rank.webp)" }} aria-hidden="true" />}
      {n ? (
        <div className="grid2">
          {options.map((o) => (
            <BookCard key={o.id} option={o} hostName={host?.name ?? "The host"} hostAvatar={host?.avatar_key ?? null}
              canRemove={isHost && !settled} meId={me.id} isHost={isHost} talk={talkFor(o.id)} settled={settled} />
          ))}
          <JumpTo bookId={jumpTo ?? null} />
        </div>
      ) : null}
      {n > 1 && !settled ? <Button href="/vote/rank" wide>{ranked ? "Change my ranking" : myRanking ? "Rank the new options" : "Rank these"}</Button> : null}
      {isHost && !settled ? (
        <Card variant="dashed" className="stack addopt">
          <span className="pill">Host only</span>
          {n >= MAX ? <p className="small">That&rsquo;s {MAX} options, which is the limit. Remove one to add another.</p>
            : <AddOption meetingId={meeting.id} count={n} max={MAX} />}
          {n > 1 && !count.counted ? (
            <ShareShortlist clubId={club.id} month={month} titles={options.map((o) => o.book.title)} deadline={shortDay(meeting.starts_at, club.timezone)} />
          ) : null}
          {countQ}
        </Card>
      ) : null}
    </main>
  );
}
