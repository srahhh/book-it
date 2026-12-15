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
  if (hosts.length < 2) redirect("/club");
  const sb = (await getServerSupabase())!;
  const { count } = await sb.from("memberships").select("member_id, member:members!inner(left_at)", { count: "exact", head: true }).is("member.left_at", null);
  return (
    <main className="slim">
      <AppBar back={{ href: "/club", label: "club" }} />
      <div className="stack">
        <h1>Leave {club.name}?</h1>
        <p>You&rsquo;ll come off the member list and the hosting order. To come back, you&rsquo;ll need a new link from someone in the club.</p>
        <p className="small">Your notes and stickers stay, with your first name on them.</p>
      </div>
      <LeaveClub clubId={club.id} clubName={club.name} otherClubs={Math.max(0, (count ?? 1) - 1)} />
    </main>
  );
}
