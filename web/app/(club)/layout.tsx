import { ClubNav } from "@/components/ClubNav";

// The signed-in club shell. Club name and your picture are placeholders until milestone 2 creates real clubs.
export default function ClubLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="app">
      {children}
      <ClubNav clubName="Book Club" />
    </div>
  );
}
