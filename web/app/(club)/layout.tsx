import { ClubNav } from "@/components/ClubNav";
import { RememberClub } from "@/components/RememberClub";
import { getClubHome } from "@/lib/club";

// The club shell: tab bar on phones, sidebar on desktop, with the current club's name.
export default async function ClubLayout({ children }: { children: React.ReactNode }) {
  const home = await getClubHome();
  return (
    <div className="app">
      {children}
      <ClubNav clubName={home?.club.name} />
      {home ? <RememberClub clubId={home.club.id} token={home.club.link_token} memberId={home.me.id} /> : null}
    </div>
  );
}
