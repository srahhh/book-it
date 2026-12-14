import { Placeholder } from "@/components/Placeholder";
export const metadata = { title: "Club · Book It" };
export default function Page() {
  return <Placeholder title="Club" milestone={9} what="Name, description, the club link, members, hosting order and recent changes." back={{ href: "/", label: "home" }} />;
}
