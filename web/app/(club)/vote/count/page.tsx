import { redirect } from "next/navigation";
import { AppBar } from "@/components/AppBar";
import { Gate } from "@/components/Gate";
import { CountView } from "@/components/vote/CountView";
import { getClubHome } from "@/lib/club";
import { monthAfter } from "@/lib/dates";
import { getCount, getShortlist } from "@/lib/vote";

export const metadata = { title: "The count · Book It" };
export const dynamic = "force-dynamic";

/** The count: ready → rounds → winner, live for everyone watching. */
export default async function CountPage() {
  const home = await getClubHome();
  if (!home) redirect("/start");
  const { club, me, meeting, memberCount, hosts } = home;
  if (!meeting) {
    return <Gate title="Book the next meeting first" text="Book options and the bring list belong to a meeting." href="/" label="Go to home" art="calendar" />;
  }
  const [{ options, ballots }, count] = await Promise.all([getShortlist(meeting.id, me.id), getCount(meeting.id)]);
  if (options.length < 2 && !count.counted) redirect("/vote");
  const host = hosts.find((h) => h.id === meeting.host_member_id);
  return (
    <main className="slim">
      <AppBar back={{ href: "/vote", label: "shortlist" }} />
      <CountView
        clubId={club.id}
        meetingId={meeting.id}
        options={options.map((o) => ({ id: o.id, title: o.book.title, author: o.book.author, pages: o.book.pages, cover_url: o.book.cover_url, addedBy: o.addedBy }))}
        ballots={ballots}
        memberCount={memberCount}
        month={monthAfter(meeting.starts_at, club.timezone)}
        hostName={host?.name ?? "the host"}
        initial={count}
      />
    </main>
  );
}
