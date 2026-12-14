import { redirect } from "next/navigation";
import { AppBar } from "@/components/AppBar";
import { Button } from "@/components/Button";
import { Card } from "@/components/Card";
import { Gate } from "@/components/Gate";
import { AddOption } from "@/components/vote/AddOption";
import { BookCard } from "@/components/vote/BookCard";
import { getClubHome } from "@/lib/club";
import { monthAfter } from "@/lib/dates";
import { ballotCurrent, getShortlist } from "@/lib/vote";

export const metadata = { title: "The shortlist · Book It" };
export const dynamic = "force-dynamic";
const MAX = 10;

/** The shortlist: the host's picks for next month's book, to explore and then rank. */
export default async function ShortlistPage() {
  const home = await getClubHome();
  if (!home) redirect("/start");
  const { club, me, meeting, hosts } = home;
  if (!meeting) {
    return <Gate title="Book the next meeting first" text="Book options and the bring list belong to a meeting." href="/" label="Go to home" art="calendar" />;
  }
  const host = hosts.find((h) => h.id === meeting.host_member_id) ?? null;
  const isHost = host?.id === me.id;
  const { options, myRanking } = await getShortlist(meeting.id, me.id);
  const n = options.length;
  const ranked = ballotCurrent(options, myRanking);

  const countQ = n > 1 ? (
    <div className="countq">
      <p className="label label--ink">Are all votes in?</p>
      <Button href="/vote/count" variant="highlight">Open the count</Button>
    </div>
  ) : null;

  return (
    <main className="wide">
      <AppBar back={{ href: "/", label: "home" }} />
      <div className="stack">
        <p className="mono">{isHost ? "Your" : host ? `${host.name}’s` : "The"} picks for {monthAfter(meeting.starts_at, club.timezone)}</p>
        <h1>The shortlist</h1>
        <p>{n ? "Explore these options, then rank the ones you’d most want to read."
          : isHost ? "Nothing here yet. Add a few options for the club to rank."
          : `Nothing here yet. ${host ? `${host.name} is hosting and` : "The host"} usually adds a few before the meeting.`}</p>
      </div>
      {n ? null : <div className="illo" style={{ backgroundImage: "url(/assets/illo/rank.webp)" }} aria-hidden="true" />}
      {n ? (
        <div className="grid2">
          {options.map((o, i) => (
            <BookCard key={o.id} option={o} hostName={host?.name ?? "The host"} hostAvatar={host?.avatar_key ?? null}
              canRemove={isHost} tone={i % 4 === 1 || i % 4 === 2 ? "butter" : "plain"} />
          ))}
        </div>
      ) : null}
      {n > 1 ? <Button href="/vote/rank" wide>{ranked ? "Change my ranking" : myRanking ? "Rank the new options" : "Rank these"}</Button> : null}
      {isHost ? (
        <Card variant="dashed" className="stack addopt">
          <span className="pill">Host only</span>
          {n >= MAX ? <p className="small">That&rsquo;s {MAX} options, which is the limit. Remove one to add another.</p>
            : <AddOption meetingId={meeting.id} count={n} max={MAX} />}
          {countQ}
        </Card>
      ) : null}
    </main>
  );
}
