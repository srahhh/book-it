import Link from "next/link";
import { Logo } from "@/components/Brand";
import { redirect } from "next/navigation";
import { PrivacyLink } from "@/components/PrivacyLink";
import { StartClubForm } from "@/components/StartClubForm";
import { getClubHome } from "@/lib/club";

export const metadata = { title: "Start a book club · Book It" };

// Joining or starting another club, for someone already in one, comes in milestone 10.
export default async function StartPage({ searchParams }: { searchParams: Promise<{ invite?: string }> }) {
  const { invite } = await searchParams;
  if (await getClubHome()) redirect("/");
  return (
    <div className="app app--bare">
      <main className="slim">
        <header className="appbar appbar--bare">
          <Link className="wordmark" href="/" aria-label="Book It home">
            <Logo className="logo" />
          </Link>
        </header>
        <StartClubForm key={invite ? "invite" : "start"} invite={!!invite} />
        <PrivacyLink />
      </main>
    </div>
  );
}
