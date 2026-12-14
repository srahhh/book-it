import { getClubHome } from "@/lib/club";
import { AppBar } from "./AppBar";
import { Card } from "./Card";

/** Stand-in screen for tabs that later milestones fill in. */
export async function Placeholder({ title, milestone, what, back }: { title: string; milestone: number; what: string; back?: { href: string; label: string } }) {
  const home = await getClubHome();
  return (
    <main>
      <AppBar back={back} avatarKey={home?.me.avatar_key} name={home?.me.name} />
      <h1>{title}</h1>
      <Card className="stack">
        <span className="pill">Milestone {milestone}</span>
        <p>{what}</p>
      </Card>
    </main>
  );
}
