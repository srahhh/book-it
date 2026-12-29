import Link from "next/link";
import { PrivacyLink } from "@/components/PrivacyLink";
import { redirect } from "next/navigation";
import { AppBar } from "@/components/AppBar";
import { Avatar } from "@/components/Avatar";
import { TextLink } from "@/components/TextLink";
import { Pen } from "@/components/icons";
import { MyClubs } from "@/components/profile/MyClubs";
import { ProfileEditor } from "@/components/profile/ProfileEditor";
import { getClubHome } from "@/lib/club";
import { getMyClubs } from "@/lib/clubs";
import { ClubTabs } from "@/components/ClubTabs";
import { getServerSupabase } from "@/lib/supabase/server";

export const metadata = { title: "Your profile · Book It" };
export const dynamic = "force-dynamic";

type Book = { id: string; title: string; author: string | null; cover_url: string | null };

/** Your profile: name and picture (this club), your star ratings (this club), dietary and reminders (all your clubs), your clubs' order. */
export default async function ProfilePage() {
  const home = await getClubHome();
  if (!home) redirect("/start");
  const { me, club, founder } = home;
  const sb = (await getServerSupabase())!;

  const [clubTabs, { data: mine }, { data: joined }, { data: shelf }, { data: favs }] = await Promise.all([
    getMyClubs(),
    sb.from("memberships").select("person_id, sort_order, member:members!inner(id, left_at, club:clubs!inner(id, name))")
      .is("member.left_at", null).order("sort_order"),
    sb.from("members").select("joined_at").eq("id", me.id).single(),
    sb.from("past_reads").select("book:books(id, title, author, cover_url)").eq("club_id", club.id)
      .order("read_on", { ascending: false, nullsFirst: false }).order("created_at", { ascending: false }),
    sb.from("ratings").select("book_id, stars").eq("member_id", me.id),
  ]);
  const clubs = ((mine ?? []) as unknown as { person_id: string; member: { id: string; club: { id: string; name: string } } }[]);
  const personId = clubs[0]?.person_id;
  const { data: settings } = personId
    ? await sb.from("person_settings").select("dietary, remind").eq("person_id", personId).maybeSingle()
    : { data: null };
  const since = joined?.joined_at ? new Date(joined.joined_at).toLocaleDateString("en-US", { month: "long", year: "numeric" }) : null;

  return (
    <main className="slim">
      <AppBar back={{ href: "/", label: "home" }} />
      <ClubTabs clubs={clubTabs} currentId={club.id} />
      <div className="row" style={{ gap: 16, flexWrap: "nowrap", alignItems: "center" }}>
        <Link href="/picture" className="av-btn" aria-label="Change your picture"><Avatar avatarKey={me.avatar_key} name={me.name} size="xl" /></Link>
        <div className="stack" style={{ gap: 4 }}>
          <h1>{me.name}</h1>
          <p className="small">{founder ? `Started ${club.name}` : since ? `Member since ${since}` : `In ${club.name}`}</p>
          <TextLink href="/picture" icon={<Pen />} className="self-start">Change picture</TextLink>
        </div>
      </div>
      <ProfileEditor clubId={club.id} personId={personId ?? ""} memberId={me.id} name={me.name}
        dietary={settings?.dietary ?? []} remind={settings?.remind ?? []}
        shelf={((shelf ?? []) as unknown as { book: Book }[]).map((r) => r.book)}
        stars={Object.fromEntries((favs ?? []).map((f) => [f.book_id as string, f.stars as number]))} />
      <MyClubs currentClubId={club.id} clubs={clubs.map((c) => ({ memberId: c.member.id, clubId: c.member.club.id, name: c.member.club.name }))} />
      <PrivacyLink />
    </main>
  );
}
