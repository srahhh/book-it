import Link from "next/link";
import { Logo } from "@/components/Brand";
import { redirect } from "next/navigation";
import { Button } from "@/components/Button";
import { getClubHome } from "@/lib/club";

export const metadata = { title: "You’ve left · Book It" };

/** After leaving your only club. */
export default async function LeftPage({ searchParams }: { searchParams: Promise<{ club?: string; deleted?: string }> }) {
  if (await getClubHome()) redirect("/");
  const { club: name, deleted } = await searchParams;
  const club = name?.slice(0, 80);
  return (
    <div className="app app--bare">
      <main className="slim">
        <header className="appbar appbar--bare">
          <Link className="wordmark" href="/start" aria-label="Book It">
            <Logo className="logo" />
          </Link>
        </header>
        <div className="stack">
          <h1>You&rsquo;ve left</h1>
          {deleted
            ? <p>{club || "The club"} and everything in it has been deleted.</p>
            : <p>You&rsquo;re no longer in {club || "the club"}. Ask a member for the club link if you change your mind.</p>}
        </div>
        <Button href="/start" className="self-start">Start a new club</Button>
      </main>
    </div>
  );
}
