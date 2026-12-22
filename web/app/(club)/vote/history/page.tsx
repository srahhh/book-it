import { after } from "next/server";
import { redirect } from "next/navigation";
import { fillMissingCovers } from "@/lib/covers";
import { AppBar } from "@/components/AppBar";
import { Gate } from "@/components/Gate";
import { History } from "@/components/history/History";
import { getClubHome } from "@/lib/club";
import { getHistory } from "@/lib/history";

export const metadata = { title: "Every book we’ve ranked · Book It" };
export const dynamic = "force-dynamic";

export default async function HistoryPage() {
  // Books saved without a cover get another lookup after the page is sent (lib/covers.ts).
  after(() => fillMissingCovers().catch(() => {}));
  const home = await getClubHome();
  if (!home) redirect("/start");
  const { club, me, meeting } = home;
  const months = await getHistory(club.id, club.timezone, me.id, meeting?.book?.id ?? null);
  if (!months.length) {
    return <Gate title="No votes yet" text="Every vote from here on shows up here, with all its options and who suggested them. Been meeting a while? Books you add to What we’ve read, with a month, show up here as that month’s pick." href="/vote" label="Go to the vote" art="shortlist" />;
  }
  return (
    <main className="wide">
      <AppBar back={{ href: "/vote", label: "the vote" }} />
      <div className="stack">
        <p className="mono">{club.name}</p>
        <h1>Every book we&rsquo;ve ranked</h1>
        <p>Each month&rsquo;s options, who put them forward, and which one won.</p>
      </div>
      <History months={months} />
    </main>
  );
}
