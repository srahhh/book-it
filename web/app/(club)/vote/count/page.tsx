import { redirect } from "next/navigation";
import { AppBar } from "@/components/AppBar";
import { Button } from "@/components/Button";
import { Gate } from "@/components/Gate";
import { getClubHome } from "@/lib/club";
import { getShortlist } from "@/lib/vote";

export const metadata = { title: "Ready to count? · Book It" };
export const dynamic = "force-dynamic";

/** Before the count: how many ballots are in. Counting itself arrives in milestone 6. */
export default async function CountPage() {
  const home = await getClubHome();
  if (!home) redirect("/start");
  const { me, meeting, memberCount } = home;
  if (!meeting) {
    return <Gate title="Book the next meeting first" text="Book options and the bring list belong to a meeting." href="/" label="Go to home" art="calendar" />;
  }
  const { options, ballots } = await getShortlist(meeting.id, me.id);
  if (options.length < 2) redirect("/vote");
  return (
    <main className="slim">
      <AppBar back={{ href: "/vote", label: "shortlist" }} />
      <div className="illo" style={{ backgroundImage: "url(/assets/illo/count.webp)" }} aria-hidden="true" />
      <div className="stack">
        <p className="mono">Host view</p>
        <h1>Ready to count?</h1>
        <p>{ballots} of {memberCount} ballots are in. Get everyone looking at one screen, then start the count.</p>
      </div>
      <Button wide disabled>Count the votes</Button>
      <p className="small">Counting together arrives in the next update.</p>
    </main>
  );
}
