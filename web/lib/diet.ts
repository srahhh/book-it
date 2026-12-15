/** The host's dietary note, as counts with no names: "Two vegetarians and one gluten-free eater are coming. One person isn't drinking." */

const NUM = ["no", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve"];
const num = (n: number) => NUM[n] ?? String(n);
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const and = (xs: string[]) => (xs.length < 3 ? xs.join(" and ") : `${xs.slice(0, -1).join(", ")} and ${xs.at(-1)}`);

const FOOD: [string, string, string][] = [
  ["Vegetarian", "vegetarian", "vegetarians"],
  ["Vegan", "vegan", "vegans"],
  ["Gluten-free", "gluten-free eater", "gluten-free eaters"],
  ["No dairy", "person who avoids dairy", "people who avoid dairy"],
  ["No nuts", "person who can’t have nuts", "people who can’t have nuts"],
];

export type DietRow = { need: string | null; people: number; coming: number };

export function dietNote(rows: DietRow[]): string {
  const coming = rows[0]?.coming ?? 0;
  if (!coming) return "Nobody has said they’re in yet. Dietary needs show here as people RSVP.";
  const n = new Map(rows.filter((r) => r.need).map((r) => [r.need!, r.people]));
  const parts = FOOD.filter(([k]) => n.get(k)).map(([k, one, many]) => `${num(n.get(k)!)} ${n.get(k) === 1 ? one : many}`);
  const out: string[] = [];
  if (parts.length) {
    const several = parts.length > 1 || (n.get(FOOD.find(([k]) => n.get(k))![0]) ?? 0) > 1;
    out.push(`${cap(and(parts))} ${several ? "are" : "is"} coming.`);
  }
  const dry = n.get("No alcohol") ?? 0;
  if (dry) out.push(dry === 1 ? "One person isn’t drinking." : `${cap(num(dry))} people aren’t drinking.`);
  if (!out.length) return coming === 1 ? "The one person coming so far has no dietary needs." : `No dietary needs among the ${num(coming)} people coming so far.`;
  return out.join(" ");
}
