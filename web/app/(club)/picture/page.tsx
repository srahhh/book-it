import { redirect } from "next/navigation";
import { AppBar } from "@/components/AppBar";
import { PictureScreen } from "@/components/PictureScreen";
import { getClubHome } from "@/lib/club";

export const metadata = { title: "Pick your picture · Book It" };

export default async function PicturePage() {
  const home = await getClubHome();
  if (!home) redirect("/start");
  return (
    <main className="slim">
      <AppBar back={{ href: "/profile", label: "your profile" }} />
      <PictureScreen memberId={home.me.id} name={home.me.name} value={home.me.avatar_key} />
    </main>
  );
}
