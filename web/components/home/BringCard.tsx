import { Button } from "../Button";
import { Card } from "../Card";

const WORDS = ["No", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten"];

/** Who's bringing what: a count of claims and the first few names, with a way into the list. */
export function BringCard({ claims, meId }: { claims: { memberId: string; name: string }[]; meId: string }) {
  const n = claims.length;
  const names = claims.map((c) => (c.memberId === meId ? "You" : c.name));
  const who = n === 0 ? "Nobody has claimed anything yet."
    : `${names.slice(0, 3).join(", ")}${n > 3 ? " and others have" : n > 1 || names[0] === "You" ? " have" : " has"} claimed something.`;
  return (
    <Card className="stack treats" aria-labelledby="bring-h">
      <h2 id="bring-h">{n ? `${WORDS[n] ?? n} ${n === 1 ? "is" : "are"} bringing treats` : "Who’s bringing what"}</h2>
      <p className="small">{who}</p>
      <Button href="/bring" variant="secondary" wide>See the list</Button>
    </Card>
  );
}
