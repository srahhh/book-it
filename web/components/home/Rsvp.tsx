"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import type { Rsvp as Answer } from "@/lib/home";
import { friendlyError, getSupabase } from "@/lib/supabase/client";
import { Chip } from "../Chip";

const CHOICES: [Answer, string][] = [["in", "I’m in"], ["maybe", "Maybe"], ["out", "Can’t make it"]];

/** What the line beside the pill says, from your answer and how many are in. */
export function rsvpLine(mine: Answer | null, inCount: number) {
  if (mine === "in") return inCount <= 1 ? "You’re the first one in" : `You and ${inCount - 1} ${inCount === 2 ? "other" : "others"} are in`;
  if (mine === "out") return "Noted. We’ll save you the gossip";
  return inCount === 0 ? "No replies yet" : `${inCount} ${inCount === 1 ? "is" : "are"} in so far`;
}

/**
 * Your answer and the count beside the pill. Tapping your answer again clears it. Saves straight away;
 * the count updates at once here and live for everyone else.
 */
export function useRsvp(meetingId: string, memberId: string, mine: Answer | null, inCount: number) {
  const router = useRouter();
  const [answer, setAnswer] = useState(mine);
  const [err, setErr] = useState("");
  const others = inCount - (mine === "in" ? 1 : 0); // everyone else's, so the count stays right as yours changes
  const count = others + (answer === "in" ? 1 : 0);

  async function pick(a: Answer) {
    const next = answer === a ? null : a;
    const before = answer;
    setAnswer(next); setErr("");
    const sb = getSupabase()!;
    const { error } = next
      ? await sb.from("rsvps").upsert({ meeting_id: meetingId, member_id: memberId, answer: next, updated_at: new Date().toISOString() })
      : await sb.from("rsvps").delete().eq("meeting_id", meetingId).eq("member_id", memberId);
    if (error) { setAnswer(before); setErr(friendlyError(error)); return; }
    router.refresh();
  }
  return { answer, count, err, pick, line: rsvpLine(answer, count) };
}

export function RsvpChips({ answer, pick }: { answer: Answer | null; pick: (a: Answer) => void }) {
  return (
    <div className="row rsvp" role="group" aria-label="Are you coming?">
      {CHOICES.map(([k, l]) => <Chip key={k} pressed={answer === k} onClick={() => pick(k)}>{l}</Chip>)}
    </div>
  );
}
