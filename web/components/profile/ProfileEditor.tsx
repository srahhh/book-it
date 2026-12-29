"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { friendlyError, getSupabase } from "@/lib/supabase/client";
import { Chip } from "../Chip";
import Link from "next/link";
import { Cover } from "../Cover";
import { RatePick } from "../Stars";
import { SaveStatus, track, type Save } from "../SaveStatus";
import { TextLink } from "../TextLink";
import { PushToggle } from "./PushToggle";
import { ChevronLeft, ChevronRight } from "../icons";

const DIET = ["Vegetarian", "Vegan", "Gluten-free", "No dairy", "No nuts", "No alcohol"];
const REMIND: [string, string][] = [["week", "A week before"], ["day", "The day before"]];
const PER = 6;

type Book = { id: string; title: string; author: string | null; cover_url: string | null };

/** Your name, your star ratings, dietary needs and reminders. Everything saves as you go. */
export function ProfileEditor({ clubId, personId, memberId, name, dietary, remind, shelf, stars }: {
  clubId: string; personId: string; memberId: string; name: string;
  dietary: string[]; remind: string[]; shelf: Book[]; stars: Record<string, number>;
}) {
  const router = useRouter();
  const [nm, setNm] = useState(name);
  const [nameSave, setNameSave] = useState<Save>("idle");
  const [diet, setDiet] = useState(dietary);
  const [dietSave, setDietSave] = useState<Save>("idle");
  const [rem, setRem] = useState(remind);
  const [remSave, setRemSave] = useState<Save>("idle");
  const [mine, setMine] = useState(stars);
  // Rated books first, highest first; the order is set when the page opens so books don't jump as you rate.
  const [order] = useState(() => [...shelf].sort((a, b) => (stars[b.id] ?? 0) - (stars[a.id] ?? 0)));
  const [page, setPage] = useState(0);
  const saved = useRef(name);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const sb = () => getSupabase()!;

  async function saveName(v = nm) {
    clearTimeout(timer.current);
    const t = v.trim();
    if (!t) { setNameSave({ error: "Add your first name." }); return; }
    if (t === saved.current) return;
    if (await track(setNameSave, () => sb().rpc("set_my_name", { cid: clubId, new_name: t }), friendlyError)) {
      saved.current = t;
      router.refresh();
    }
  }

  function toggle(list: string[], v: string) { return list.includes(v) ? list.filter((x) => x !== v) : [...list, v]; }
  async function saveDiet(v: string) {
    const next = toggle(diet, v); setDiet(next);
    if (!(await track(setDietSave, () => sb().from("person_settings").upsert({ person_id: personId, dietary: next }), friendlyError))) setDiet(diet);
  }
  async function saveRemind(v: string) {
    const next = toggle(rem, v); setRem(next);
    if (!(await track(setRemSave, () => sb().from("person_settings").upsert({ person_id: personId, remind: next }), friendlyError))) setRem(rem);
  }

  const pages = Math.max(1, Math.ceil(shelf.length / PER));
  const p = Math.min(page, pages - 1);
  return (
    <>
      <div className="stack" style={{ gap: 8 }}>
        <label htmlFor="prof-name">Name</label>
        <input type="text" id="prof-name" maxLength={40} autoComplete="given-name" placeholder="First name is plenty" value={nm}
          aria-invalid={typeof nameSave === "object" || undefined} aria-describedby="name-save"
          onChange={(e) => { setNm(e.target.value); setNameSave("idle"); clearTimeout(timer.current); const v = e.target.value; timer.current = setTimeout(() => saveName(v), 900); }}
          onBlur={() => saveName()} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); saveName(); } }} />
        <SaveStatus state={nameSave} id="name-save" />
      </div>

      <section className="stack" aria-labelledby="faves-h">
        <h2 id="faves-h">Your ratings</h2>
        <p className="small">{shelf.length ? "Your stars are only seen by you. The club sees the average." : "Books the club has read show up here, ready for your stars."}</p>
        {shelf.length ? (
          <ul className="myrate">
            {order.slice(p * PER, p * PER + PER).map((b) => (
              <li key={b.id} className="tile">
                <Link className="tcov" href={`/notes?book=${b.id}`} aria-label={`${b.title}: notes`}>
                  <Cover title={b.title} src={b.cover_url} width={108} />
                  {mine[b.id] === 5 ? <span className="fav5" aria-hidden="true">Fave</span> : null}
                </Link>
                <RatePick small clubId={clubId} memberId={memberId} bookId={b.id} title={b.title} mine={mine[b.id] ?? 0}
                  onSaved={(n) => setMine((m) => ({ ...m, [b.id]: n }))} />
                {mine[b.id] ? null : <span className="mono">Not rated</span>}
              </li>
            ))}
          </ul>
        ) : null}
        {pages > 1 ? (
          <nav className="pager" aria-label="Ratings pages">
            <TextLink icon={<ChevronLeft />} iconPosition="before" disabled={p === 0} onClick={() => setPage(p - 1)} aria-label="Previous page">Previous</TextLink>
            <span className="small">Page {p + 1} of {pages}</span>
            <TextLink icon={<ChevronRight />} disabled={p >= pages - 1} onClick={() => setPage(p + 1)} aria-label="Next page">Next</TextLink>
          </nav>
        ) : null}
      </section>

      <section className="stack" aria-labelledby="diet-h">
        <h2 id="diet-h">Dietary</h2>
        <div className="row" role="group" aria-labelledby="diet-h">
          {DIET.map((d) => <Chip key={d} pressed={diet.includes(d)} onClick={() => saveDiet(d)}>{d}</Chip>)}
        </div>
        <p className="small">Only the host sees these, as a count with no names. They apply in all your clubs.</p>
        <SaveStatus state={dietSave} />
      </section>

      <section className="stack" aria-labelledby="rem-h">
        <h2 id="rem-h">Remind me</h2>
        <div className="row" role="group" aria-labelledby="rem-h">
          {REMIND.map(([k, l]) => <Chip key={k} pressed={rem.includes(k)} onClick={() => saveRemind(k)}>{l}</Chip>)}
        </div>
        <p className="small">Before each meeting, in all your clubs, unless you’ve said you can’t make it.</p>
        <SaveStatus state={remSave} />
        <PushToggle wanted={rem.length > 0} />
      </section>
    </>
  );
}
