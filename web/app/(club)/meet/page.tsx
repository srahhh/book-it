import { redirect } from "next/navigation";

// Meet opens on the vote; the toggle there switches to the bring list.
export default function MeetPage() { redirect("/vote"); }
