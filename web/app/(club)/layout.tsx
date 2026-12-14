import { ClubNav } from "@/components/ClubNav";
import { getClubHome } from "@/lib/club";

// The club shell: tab bar on phones, sidebar on desktop, with the current club's name.
export default async function ClubLayout({ children }: { children: React.ReactNode }) {
  const home = await getClubHome();
  return (
    <div className="app">
      {children}
      <ClubNav clubName={home?.club.name} />
    </div>
  );
}
