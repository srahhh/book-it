import { ClubNav } from "@/components/ClubNav";
import { RememberClub } from "@/components/RememberClub";
import { getClubHome } from "@/lib/club";
import { getMyClubs } from "@/lib/clubs";

// The club shell: tab bar on phones, sidebar on desktop (with the club switcher at its foot).
export default async function ClubLayout({ children }: { children: React.ReactNode }) {
  const home = await getClubHome();
  const clubs = home ? await getMyClubs() : [];
  return (
    <div className="app">
      {children}
      <ClubNav clubs={clubs} currentClubId={home?.club.id} />
      {home ? <RememberClub clubId={home.club.id} token={home.club.link_token} memberId={home.me.id} /> : null}
    </div>
  );
}
