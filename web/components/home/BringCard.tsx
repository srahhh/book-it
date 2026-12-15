import { Button } from "../Button";
import { Card } from "../Card";

const WORDS = ["No", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten"];

/** Who's bringing what: a count of claims and the first few names, with a way into the list. */
export function BringCard({ claims, meId }: { claims: { memberId: string; name: string }[]; meId: string }) {
  const n = claims.length;
  // You first, then everyone else: "You and Srahhh have claimed something."
  const names = [...claims.filter((c) => c.memberId === meId).map(() => "You"), ...claims.filter((c) => c.memberId !== meId).map((c) => c.name)];
  const shown = n > 3 ? [...names.slice(0, 2), `${n - 2} others`] : names;
  const list = shown.length < 2 ? shown[0] : `${shown.slice(0, -1).join(", ")} and ${shown.at(-1)}`;
  const who = n === 0 ? "Nobody has claimed anything yet."
    : `${list} ${n === 1 && names[0] !== "You" ? "has" : "have"} claimed something.`;
  return (
    <Card className="stack treats" aria-labelledby="bring-h">
      <h2 id="bring-h">{n ? `${WORDS[n] ?? n} ${n === 1 ? "is" : "are"} bringing treats` : "Who’s bringing what"}</h2>
      <p className="small">{who}</p>
      <Button href="/bring" variant="secondary" wide>See the list</Button>
    </Card>
  );
}
