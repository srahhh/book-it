import { redirect } from "next/navigation";
import { TextLink } from "@/components/TextLink";
import { ArrowRight } from "@/components/icons";
import { AppBar } from "@/components/AppBar";
import { Button } from "@/components/Button";
import { Card } from "@/components/Card";
import { Gate } from "@/components/Gate";
import { AddOption } from "@/components/vote/AddOption";
import { BookCard } from "@/components/vote/BookCard";
import { JumpTo } from "@/components/vote/JumpTo";
import { ShareShortlist } from "@/components/vote/ShareShortlist";
import { getClubHome } from "@/lib/club";
import { monthAfter, shortDay } from "@/lib/dates";
import { ballotCurrent, getCount, getShortlist } from "@/lib/vote";

export const metadata = { title: "The shortlist · Book It" };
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
  const host = hosts.find((h) => h.id === meeting.host_member_id) ?? null;
  const isHost = host?.id === me.id;
  const [{ options, myRanking }, count] = await Promise.all([getShortlist(meeting.id, me.id), getCount(meeting.id)]);
  const month = monthAfter(meeting.starts_at, club.timezone);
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
    <main className="wide">
      <AppBar back={{ href: "/", label: "home" }} />
      <div className="stack">
        <p className="mono">{isHost ? "Your" : host ? `${host.name}’s` : "The"} picks for {month}</p>
        <h1>The shortlist</h1>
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
              canRemove={isHost && !settled} />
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
      <TextLink href="/vote/history" icon={<ArrowRight />} className="self-start">Every book we&rsquo;ve ranked</TextLink>
    </main>
  );
}
