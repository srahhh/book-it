import { after } from "next/server";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Card } from "@/components/Card";
import { Cover } from "@/components/Cover";
import { Shelf } from "@/components/home/Shelf";
import { BOOK_PARTS, Toggle } from "@/components/Toggle";
import { ArrowRight } from "@/components/icons";
import { fillMissingCovers } from "@/lib/covers";
import { getClubHome } from "@/lib/club";
import { getHomeDetails } from "@/lib/home";
import { getRatings } from "@/lib/ratings";

export const metadata = { title: "Books · Book It" };
export const dynamic = "force-dynamic";

/** Books: what we're reading now, then every book we've read (or, on the toggle, every book we've shortlisted). */
export default async function BooksPage() {
  after(() => fillMissingCovers().catch(() => {}));
  const home = await getClubHome();
  if (!home) redirect("/start");
  const { club, me, meeting, hosts } = home;
  const [d, r] = await Promise.all([getHomeDetails(club.id, meeting?.id ?? null, me.id), getRatings(club.id, me.id)]);
  const now = meeting?.book ?? d.official;

  return (
    <main className="wide full books tabpage">
      <div className="stack">
        <p className="mono">{club.name}</p>
        <h1>Books</h1>
        <p>What we&rsquo;re reading, what we&rsquo;ve read and every book we&rsquo;ve shortlisted. Tap a book to see its notes.</p>
      </div>
      {now ? (
        <Card className="stack rnow-card">
          <p className="mono">Reading now</p>
          <Link className="book nbook rnow" href={`/notes?book=${now.id}&from=books`}>
            <div className="stack">
              <h2>{now.title}</h2>
              {now.author ? <p className="small">{now.author}</p> : null}
              <span className="link link--icon">Notes<span className="ib"><ArrowRight size={14} /></span></span>
            </div>
            <Cover title={now.title} src={now.cover_url} width={84} />
          </Link>
        </Card>
      ) : null}
      <Toggle label="Books" items={BOOK_PARTS} current="read" />
      <Shelf clubId={club.id} books={d.shelf} ratings={Object.fromEntries(r.byBook)}
        members={hosts.map((m) => ({ id: m.id, name: m.id === me.id ? "You" : m.name }))} />
    </main>
  );
}
