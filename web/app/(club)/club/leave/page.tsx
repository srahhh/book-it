import { redirect } from "next/navigation";
import { AppBar } from "@/components/AppBar";
import { LeaveClub } from "@/components/club/LeaveClub";
import { getClubHome } from "@/lib/club";
import { getServerSupabase } from "@/lib/supabase/server";

export const metadata = { title: "Leave the club · Book It" };
export const dynamic = "force-dynamic";

export default async function LeavePage() {
  const home = await getClubHome();
  if (!home) redirect("/start");
  const { club, hosts } = home;
  // The last person out takes the club with them, so they get a different warning.
  const last = hosts.length < 2;
  const sb = (await getServerSupabase())!;
  const { count } = await sb.from("memberships").select("member_id, member:members!inner(left_at)", { count: "exact", head: true }).is("member.left_at", null);
  return (
    <main className="slim">
      <AppBar back={{ href: "/club", label: "club" }} />
      {last ? (
        <div className="stack">
          <h1>Leave and delete {club.name}?</h1>
          <p>You&rsquo;re the only one here, so leaving deletes the club and all its data: meetings, votes, What we&rsquo;ve read, notes and Recent changes.</p>
          <p><strong>This can&rsquo;t be undone.</strong> The club link will stop working too.</p>
        </div>
      ) : (
        <div className="stack">
          <h1>Leave {club.name}?</h1>
          <p>You&rsquo;ll come off the member list and the hosting order. To come back, you&rsquo;ll need a new link from someone in the club.</p>
          <p className="small">Your notes and stickers stay, with your first name on them.</p>
        </div>
      )}
      <LeaveClub clubId={club.id} clubName={club.name} last={last} otherClubs={Math.max(0, (count ?? 1) - 1)} />
    </main>
  );
}
