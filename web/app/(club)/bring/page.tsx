import { redirect } from "next/navigation";
import { AppBar } from "@/components/AppBar";
import { Avatar } from "@/components/Avatar";
import { BringForm } from "@/components/BringForm";
import { Card } from "@/components/Card";
import { Gate } from "@/components/Gate";
import { LiveRefresh } from "@/components/home/LiveRefresh";
import { getClubHome } from "@/lib/club";
import { shortDay } from "@/lib/dates";
import { dietNote, type DietRow } from "@/lib/diet";
import { getServerSupabase } from "@/lib/supabase/server";

export const metadata = { title: "Bring list · Book It" };
export const dynamic = "force-dynamic";
const WORDS = ["No one", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten", "Eleven", "Twelve"];

/** Who's bringing what to the next meeting: everyone in hosting order, your claim, and the host's dietary note. */
export default async function BringPage() {
  const home = await getClubHome();
  if (!home) redirect("/start");
  const { club, me, meeting, hosts } = home;
  if (!meeting) {
    return <Gate title="Book the next meeting first" text="Book options and the bring list belong to a meeting." href="/" label="Go to home" art="calendar" />;
  }
  const sb = (await getServerSupabase())!;
  const [claims, diet] = await Promise.all([
    sb.from("claims").select("member_id, text").eq("meeting_id", meeting.id),
    sb.rpc("dietary_summary", { mid: meeting.id }),
  ]);
  const by = new Map(((claims.data ?? []) as { member_id: string; text: string }[]).map((c) => [c.member_id, c.text]));
  const n = hosts.filter((h) => by.has(h.id)).length;
  const where = `${shortDay(meeting.starts_at, club.timezone)}${meeting.place ? ` at ${meeting.place}` : ""}`;

  return (
    <main className="slim">
      <LiveRefresh meetingId={meeting.id} />
      <AppBar back={{ href: "/", label: "home" }} />
      <div className="illo" style={{ backgroundImage: "url(/assets/illo/bring.webp)" }} aria-hidden="true" />
      <div className="stack">
        <p className="mono">{where}</p>
        <h1>{n ? `${WORDS[n] ?? n} ${n === 1 ? "is" : "are"} bringing treats` : "Who’s bringing what"}</h1>
      </div>
      <Card className="claims" aria-label="Who’s bringing what">
        <ul>
          {hosts.map((h) => (
            <li key={h.id} className="claim">
              <Avatar avatarKey={h.avatar_key} name={h.name} />
              <div className="what">
                <h3>{h.id === me.id ? "You" : h.name}{h.id === meeting.host_member_id ? <span className="mono"> · hosting</span> : null}</h3>
                <p className={`small${by.has(h.id) ? "" : " empty"}`}>{by.get(h.id) ?? "Nothing yet"}</p>
              </div>
            </li>
          ))}
        </ul>
      </Card>
      <BringForm meetingId={meeting.id} memberId={me.id} current={by.get(me.id) ?? null} />
      <Card className="stack" aria-labelledby="host-h">
        <p className="mono" id="host-h">For the host</p>
        <p>{dietNote((diet.data ?? []) as DietRow[])}</p>
      </Card>
    </main>
  );
}
