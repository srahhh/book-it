import Link from "next/link";
import { redirect } from "next/navigation";
import { AppBar } from "@/components/AppBar";
import { Avatar } from "@/components/Avatar";
import { Card } from "@/components/Card";
import { TextLink } from "@/components/TextLink";
import { ArrowRight } from "@/components/icons";
import { getClubHome } from "@/lib/club";

export const metadata = { title: "Your profile · Book It" };

// Just your name and picture for now; the full profile is milestone 9.
export default async function ProfilePage() {
  const home = await getClubHome();
  if (!home) redirect("/start");
  const { me, club } = home;
  return (
    <main>
      <AppBar back={{ href: "/", label: "home" }} />
      <div className="row" style={{ gap: 16, flexWrap: "nowrap" }}>
        <Link href="/picture" className="av-btn" tabIndex={-1} aria-hidden="true"><Avatar avatarKey={me.avatar_key} name={me.name} size="xl" /></Link>
        <div className="stack" style={{ gap: 4 }}>
          <h1>{me.name}</h1>
          <p className="small">In {club.name}</p>
        </div>
      </div>
      <TextLink href="/picture" icon={<ArrowRight />} className="self-start">Change your picture</TextLink>
      <Card className="stack">
        <span className="pill">Milestone 9</span>
        <p>Favorites, dietary needs, reminders and your clubs land here.</p>
      </Card>
    </main>
  );
}
