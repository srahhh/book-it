"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { friendlyError, getSupabase } from "@/lib/supabase/client";
import { SaveStatus, track, type Save } from "../SaveStatus";
import { rememberClub } from "../ClubTabs";
import { TextLink } from "../TextLink";
import { Plus } from "../icons";

const RANKS = ["Primary", "Secondary", "Tertiary"];
const MAX = 3;
type Mine = { memberId: string; clubId: string; name: string };

/** Your clubs in the order you see them. With one club, just its name and Manage Club. */
export function MyClubs({ clubs, currentClubId }: { clubs: Mine[]; currentClubId: string }) {
  const router = useRouter();
  const [list, setList] = useState(clubs);
  const [save, setSave] = useState<Save>("idle");

  async function move(from: number, to: number) {
    const next = [...list];
    const [c] = next.splice(from, 1); next.splice(to, 0, c);
    setList(next);
    const ok = await track(setSave, () => getSupabase()!.rpc("order_my_clubs", { ids: next.map((x) => x.memberId) }), friendlyError);
    if (ok) router.refresh(); else setList(list);
  }

  // Manage Club for another club switches to it first.
  function manage(c: Mine) {
    if (c.clubId !== currentClubId) rememberClub(c.clubId);
    router.push("/club");
    router.refresh();
  }
  const another = list.length < MAX
    ? <TextLink href="/another" icon={<Plus size={16} stroke={1.6} />} className="self-start">Join or start another club</TextLink>
    : <p className="small">You&rsquo;re in {MAX} clubs (the maximum allowed).</p>;

  if (list.length < 2) {
    return (
      <section className="stack" aria-label="Your club">
        <div className="row between"><p className="mono">{list[0]?.name}</p><TextLink href="/club">Manage Club</TextLink></div>
        {another}
      </section>
    );
  }
  return (
    <section className="stack" aria-labelledby="clubs-h">
      <h2 id="clubs-h">Your clubs</h2>
      <p className="small">Your primary club opens first. Secondary and tertiary follow it in the tabs at the top. This only changes what you see.</p>
      <ul className="myclubs">
        {list.map((c, i) => (
          <li key={c.memberId}>
            <div className="stack" style={{ gap: 4 }}>
              <strong>{c.name}</strong>
              <TextLink onClick={() => manage(c)} className="self-start">Manage Club</TextLink>
            </div>
            <select aria-label={`Order for ${c.name}`} value={i} onChange={(e) => move(i, Number(e.target.value))}>
              {list.map((_, j) => <option key={j} value={j}>{RANKS[j]}</option>)}
            </select>
          </li>
        ))}
      </ul>
      <SaveStatus state={save} />
      {another}
    </section>
  );
}
