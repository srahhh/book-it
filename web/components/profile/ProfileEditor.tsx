"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { friendlyError, getSupabase } from "@/lib/supabase/client";
import { Chip } from "../Chip";
import { Cover } from "../Cover";
import { SaveStatus, track, type Save } from "../SaveStatus";
import { TextLink } from "../TextLink";
import { PushToggle } from "./PushToggle";
import { ChevronLeft, ChevronRight } from "../icons";

const DIET = ["Vegetarian", "Vegan", "Gluten-free", "No dairy", "No nuts", "No alcohol"];
const REMIND: [string, string][] = [["week", "A week before"], ["day", "The day before"]];
const PER = 6;

type Book = { id: string; title: string; author: string | null; cover_url: string | null };

/** Your name, favorites, dietary needs and reminders. Everything saves as you go. */
export function ProfileEditor({ clubId, personId, memberId, name, dietary, remind, shelf, favorites }: {
  clubId: string; personId: string; memberId: string; name: string;
  dietary: string[]; remind: string[]; shelf: Book[]; favorites: string[];
}) {
  const router = useRouter();
  const [nm, setNm] = useState(name);
  const [nameSave, setNameSave] = useState<Save>("idle");
  const [diet, setDiet] = useState(dietary);
  const [dietSave, setDietSave] = useState<Save>("idle");
  const [rem, setRem] = useState(remind);
  const [remSave, setRemSave] = useState<Save>("idle");
  const [favs, setFavs] = useState(new Set(favorites));
  const [favSave, setFavSave] = useState<Save>("idle");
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
  async function fav(b: Book) {
    const on = !favs.has(b.id);
    const next = new Set(favs); if (on) next.add(b.id); else next.delete(b.id);
    setFavs(next);
    const ok = await track(setFavSave, () => on
      ? sb().from("favorites").insert({ member_id: memberId, book_id: b.id })
      : sb().from("favorites").delete().eq("member_id", memberId).eq("book_id", b.id), friendlyError);
    if (!ok) setFavs(favs);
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
        <h2 id="faves-h">Your Faves</h2>
        <p className="small">{shelf.length ? "Only seen by you. Tap a book to add or remove a favorite." : "Books the club has read show up here. Pick your favorites; only you see them."}</p>
        {shelf.length ? (
          <ul className="faves">
            {shelf.slice(p * PER, p * PER + PER).map((b) => (
              <li key={b.id}>
                <button type="button" aria-pressed={favs.has(b.id)} aria-label={b.title} onClick={() => fav(b)}>
                  <Cover title={b.title} src={b.cover_url} width={108} />
                </button>
              </li>
            ))}
          </ul>
        ) : null}
        {pages > 1 ? (
          <nav className="pager" aria-label="Favorites pages">
            <TextLink icon={<ChevronLeft />} iconPosition="before" disabled={p === 0} onClick={() => setPage(p - 1)} aria-label="Previous page">Previous</TextLink>
            <span className="small">Page {p + 1} of {pages}</span>
            <TextLink icon={<ChevronRight />} disabled={p >= pages - 1} onClick={() => setPage(p + 1)} aria-label="Next page">Next</TextLink>
          </nav>
        ) : null}
        <SaveStatus state={favSave} />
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
