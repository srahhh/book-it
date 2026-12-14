import { redirect } from "next/navigation";
import { AppBar } from "@/components/AppBar";
import { Card } from "@/components/Card";
import { BookMeetingForm } from "@/components/home/BookMeetingForm";
import { HostingOrder } from "@/components/home/HostingOrder";
import { MeetingHero } from "@/components/home/MeetingHero";
import { ReadBand } from "@/components/home/ReadBand";
import { SetupChecklist } from "@/components/home/SetupChecklist";
import { getClubHome } from "@/lib/club";

export const dynamic = "force-dynamic";

export default async function Home() {
  const home = await getClubHome();
  if (!home) redirect("/start");
  const { club, me, hosts, memberCount, meeting, founder } = home;
  const host = meeting ? hosts.find((h) => h.id === meeting.host_member_id) : undefined;

  return (
    <main className="wide home">
      <AppBar avatarKey={me.avatar_key} name={me.name} />
      <div className="cols">
        <div className="col lead">
          {founder ? <SetupChecklist
            club={club}
            memberCount={memberCount}
            meId={me.id}
            meeting={meeting ? { id: meeting.id, hasBook: !!meeting.book, decideTogether: meeting.decide_together } : null}
          /> : null}
          {meeting ? (
            <MeetingHero meeting={meeting} tz={club.timezone} host={host} meId={me.id} firstMeeting />
          ) : (
            <BookMeetingForm clubId={club.id} first hosts={hosts.map((h) => ({ id: h.id, name: h.name, isMe: h.id === me.id }))} />
          )}
        </div>
        <div className="col side">
          <HostingOrder hosts={hosts} me={me} club={club} meeting={meeting} />
        </div>
        <Card className="stack vote" aria-labelledby="opts-h">
          <h2 id="opts-h">Book options</h2>
          <p className="small">
            {meeting ? "Suggest books for the next pick here. The shortlist opens in a later update." : "Book options and the bring list open up once the next meeting is booked."}
          </p>
        </Card>
      </div>
      <ReadBand />
    </main>
  );
}
