import Link from "next/link";
import { redirect } from "next/navigation";
import { PrivacyLink } from "@/components/PrivacyLink";
import { StartClubForm } from "@/components/StartClubForm";
import { getClubHome } from "@/lib/club";

export const metadata = { title: "Start a book club · Book It" };

// Joining or starting another club, for someone already in one, comes in milestone 10.
export default async function StartPage() {
  if (await getClubHome()) redirect("/");
  return (
    <div className="app app--bare">
      <main className="slim">
        <header className="appbar appbar--bare">
          <Link className="wordmark" href="/start" aria-label="Book It">
            <img src="/assets/logo-book.png" alt="" width={90} height={65} />
          </Link>
        </header>
        <StartClubForm />
        <PrivacyLink />
      </main>
    </div>
  );
}
