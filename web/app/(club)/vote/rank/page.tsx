import { redirect } from "next/navigation";
import { AppBar } from "@/components/AppBar";
import { Button } from "@/components/Button";
import { Gate } from "@/components/Gate";
import { TextLink } from "@/components/TextLink";
import { BookCard } from "@/components/vote/BookCard";
import { RankList } from "@/components/vote/RankList";
import { getClubHome } from "@/lib/club";
import { longDay } from "@/lib/dates";
import { ballotCurrent, ballotOrder, getCount, getShortlist } from "@/lib/vote";

export const metadata = { title: "Rank them · Book It" };
export const dynamic = "force-dynamic";

/** Rank the shortlist, or, once your ballot is sealed, see your top pick. */
export default async function RankPage({ searchParams }: { searchParams: Promise<{ edit?: string }> }) {
  const home = await getClubHome();
  if (!home) redirect("/start");
  const { club, me, meeting, hosts } = home;
  if (!meeting) {
    return <Gate title="Book the next meeting first" text="Book options and the bring list belong to a meeting." href="/" label="Go to home" art="calendar" />;
  }
  const [{ options, myRanking }, count] = await Promise.all([getShortlist(meeting.id, me.id), getCount(meeting.id)]);
  if (count.confirmed) redirect("/vote/count");
  if (options.length < 2) redirect("/vote");
  const host = hosts.find((h) => h.id === meeting.host_member_id) ?? null;
  const ordered = ballotOrder(options, myRanking);
  const sealed = ballotCurrent(options, myRanking);
  const editing = (await searchParams).edit === "1";

  if (sealed && !editing) {
    const top = ordered[0];
    return (
      <main className="slim">
        <AppBar back={{ href: "/", label: "home" }} />
        <BookCard option={top} hostName={host?.name ?? "The host"} hostAvatar={host?.avatar_key ?? null} canRemove={false}
          meId={me.id} isHost={host?.id === me.id} talk={{ readers: [], comments: [] }} settled />
        <div className="stack">
          <h1>Ballot sealed</h1>
          <p>Your top pick is <b>{top.book.title}</b>. Nobody sees anyone&rsquo;s ranking, just the results when we count together on {longDay(meeting.starts_at, club.timezone)}.</p>
        </div>
        <div className="row">
          <Button href="/vote/rank?edit=1" variant="secondary">Change my ranking</Button>
          <Button href="/">Done</Button>
        </div>
        {host?.id === me.id ? <p className="small">Hosting? <TextLink href="/vote/count">Open the count</TextLink></p> : null}
      </main>
    );
  }

  return (
    <main className="slim">
      <AppBar back={{ href: "/vote", label: "shortlist" }} />
      <div className="stack">
        <h1>Rank them</h1>
        <p>With 1 being the option you most want to read: drag to reorder, or use the arrows.</p>
        {myRanking && !sealed ? <p className="small" role="status">The shortlist changed since you ranked. New options are at the bottom; have a look, then seal it again.</p> : null}
      </div>
      <RankList
        meetingId={meeting.id}
        items={ordered.map((o) => ({ id: o.id, title: o.book.title, cover: o.book.cover_url, genre: o.book.genre }))}
      />
    </main>
  );
}
