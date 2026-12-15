import { redirect } from "next/navigation";
import { AnotherClub } from "@/components/AnotherClub";
import { AppBar } from "@/components/AppBar";
import { Button } from "@/components/Button";
import { getClubHome } from "@/lib/club";
import { MAX_CLUBS, getMyClubs } from "@/lib/clubs";

export const metadata = { title: "Join or start another club · Book It" };
export const dynamic = "force-dynamic";

export default async function AnotherPage() {
  const home = await getClubHome();
  if (!home) redirect("/start");
  const clubs = await getMyClubs();
  const full = clubs.length >= MAX_CLUBS;
  return (
    <main className="slim">
      <AppBar back={{ href: "/profile", label: "your profile" }} />
      <div className="stack">
        <h1>Join or start another club</h1>
        <p>{full ? `You’re in ${MAX_CLUBS} clubs (the maximum allowed). Leave one to make room.`
          : `You can be in up to ${MAX_CLUBS} clubs. Each one gets its own tab on Home, in the order you choose.`}</p>
      </div>
      {full ? <Button href="/profile" className="self-start">See your clubs</Button> : <AnotherClub name={home.me.name} avatar={home.me.avatar_key} />}
    </main>
  );
}
