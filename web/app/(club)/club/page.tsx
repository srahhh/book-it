import { redirect } from "next/navigation";
import { AppBar } from "@/components/AppBar";
import { Card } from "@/components/Card";
import { ClubDetails } from "@/components/club/ClubDetails";
import { Members } from "@/components/club/Members";
import { getClubHome } from "@/lib/club";
import { fmt, shortDay, turnMonth } from "@/lib/dates";
import { getServerSupabase } from "@/lib/supabase/server";

export const metadata = { title: "Club · Book It" };
export const dynamic = "force-dynamic";

/** The club: name and description, the club link, members in hosting order, and Recent changes. */
export default async function ClubPage() {
  const home = await getClubHome();
  if (!home) redirect("/start");
  const { club, me, hosts, meeting } = home;
  const sb = (await getServerSupabase())!;
  const { data: log } = await sb.from("activity").select("id, text, created_at").eq("club_id", club.id)
    .order("created_at", { ascending: false }).limit(30);
  const tz = club.timezone;
  const turns = meeting ? hosts.map((_, i) => longMonth(meeting.starts_at, tz, i)) : null;

  return (
    <main className="slim">
      <AppBar back={{ href: "/", label: "home" }} />
      <div className="stack" style={{ gap: 6 }}>
        <h1>{club.name}</h1>
        <p className="mono">{hosts.length} of 20 members</p>
      </div>
      <ClubDetails clubId={club.id} name={club.name} description={club.description} />
      <Members clubId={club.id} token={club.link_token} meId={me.id}
        hosts={hosts} meetingId={meeting?.id ?? null}
        hostingDay={meeting ? shortDay(meeting.starts_at, tz) : null} turns={turns} />
      <section className="stack" aria-labelledby="log-h">
        <h2 id="log-h">Recent changes</h2>
        {log?.length ? (
          <Card className="claims log">
            <ul>
              {log.map((a) => (
                <li key={a.id} className="claim">
                  <p className="what">{a.text}</p>
                  <span className="mono">{fmt(a.created_at, tz, { month: "short", day: "numeric" })}</span>
                </li>
              ))}
            </ul>
          </Card>
        ) : <p className="small">Nothing yet. Changes anyone makes to the club show up here, with their name.</p>}
      </section>
    </main>
  );
}

/** "March": the month someone k turns after this meeting hosts. */
function longMonth(iso: string, tz: string, k: number) {
  const short = turnMonth(iso, tz, k);
  return new Date(`${short} 1, 2000`).toLocaleDateString("en-US", { month: "long" });
}
