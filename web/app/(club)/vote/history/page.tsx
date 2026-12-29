import { after } from "next/server";
import { redirect } from "next/navigation";
import { fillMissingCovers } from "@/lib/covers";
import { BOOK_PARTS, Toggle } from "@/components/Toggle";
import { History } from "@/components/history/History";
import { getClubHome } from "@/lib/club";
import { getHistory } from "@/lib/history";

export const metadata = { title: "Every book we’ve shortlisted · Books · Book It" };
export const dynamic = "force-dynamic";

export default async function HistoryPage() {
  // Books saved without a cover get another lookup after the page is sent (lib/covers.ts).
  after(() => fillMissingCovers().catch(() => {}));
  const home = await getClubHome();
  if (!home) redirect("/start");
  const { club, me, meeting } = home;
  const months = await getHistory(club.id, club.timezone, me.id, meeting?.book?.id ?? null);
  return (
    <main className="wide full books tabpage">
      <div className="stack">
        <p className="mono">{club.name}</p>
        <h1>Books</h1>
        <p>What we&rsquo;re reading, what we&rsquo;ve read and every book we&rsquo;ve shortlisted. Tap a book to see its notes.</p>
      </div>
      <Toggle label="Books" items={BOOK_PARTS} current="ranked" />
      <div className="stack">
        <h2 className="sech">Every book we&rsquo;ve shortlisted</h2>
        <p>Each month&rsquo;s options, who put them forward, and which one won.</p>
      </div>
      {months.length ? <History months={months} />
        : <p>No votes yet. Every vote from here on shows up here, with all its options and who suggested them. Books you add to What we&rsquo;ve read, with a month, show up here as that month&rsquo;s pick.</p>}
    </main>
  );
}
