import { Placeholder } from "@/components/Placeholder";
export const metadata = { title: "Your profile · Book It" };
export default function Page() {
  return <Placeholder title="Your profile" milestone={9} what="Your name and picture, favorites, dietary needs, reminders and your clubs." back={{ href: "/", label: "home" }} />;
}
