"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { friendlyError, getSupabase } from "@/lib/supabase/client";
import { SaveStatus, track, type Save } from "../SaveStatus";
import { TextLink } from "../TextLink";

const RANKS = ["Primary", "Secondary", "Tertiary"];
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

  if (list.length < 2) {
    return (
      <section className="stack" aria-label="Your club">
        <div className="row between"><p className="mono">{list[0]?.name}</p><TextLink href="/club">Manage Club</TextLink></div>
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
              {c.clubId === currentClubId ? <TextLink href="/club" className="self-start">Manage Club</TextLink> : null}
            </div>
            <select aria-label={`Order for ${c.name}`} value={i} onChange={(e) => move(i, Number(e.target.value))}>
              {list.map((_, j) => <option key={j} value={j}>{RANKS[j]}</option>)}
            </select>
          </li>
        ))}
      </ul>
      <SaveStatus state={save} />
    </section>
  );
}
