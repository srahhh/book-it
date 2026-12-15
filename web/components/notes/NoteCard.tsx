"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { friendlyError, getSupabase } from "@/lib/supabase/client";
import { Avatar } from "../Avatar";
import { TextLink } from "../TextLink";
import { Plus, Trash } from "../icons";
import { STICKERS, STICKER_NAME, StickerIcon, type StickerKey } from "./stickers";

export type Note = {
  id: string; kind: "insight" | "quote"; page: number | null; text: string;
  author: string; avatar: string | null; mine: boolean;
  stickers: { key: StickerKey; count: number; mine: boolean }[];
};

/** One note: who wrote it, the note, stickers anyone can toggle, and delete for your own. */
export function NoteCard({ note, meId }: { note: Note; meId: string }) {
  const router = useRouter();
  const [stickers, setStickers] = useState(note.stickers);
  const [picker, setPicker] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  useEffect(() => setStickers(note.stickers), [note.stickers]);

  async function toggle(k: StickerKey) {
    const was = stickers.find((s) => s.key === k);
    const on = !was?.mine;
    // Show it straight away; the database is the judge.
    setStickers((list) => {
      const next = list.map((s) => (s.key === k ? { ...s, mine: on, count: s.count + (on ? 1 : -1) } : s)).filter((s) => s.count > 0);
      return on && !was ? [...next, { key: k, count: 1, mine: true }] : next;
    });
    setPicker(false); setErr(null);
    const sb = getSupabase()!;
    const { error } = on
      ? await sb.from("note_reactions").insert({ note_id: note.id, member_id: meId, sticker_key: k })
      : await sb.from("note_reactions").delete().eq("note_id", note.id).eq("member_id", meId).eq("sticker_key", k);
    if (error && !error.message.includes("duplicate")) { setErr(friendlyError(error)); setStickers(note.stickers); }
  }

  async function remove() {
    const { error } = await getSupabase()!.from("notes").delete().eq("id", note.id);
    if (error) { setErr(friendlyError(error)); return; }
    router.refresh();
  }

  const kind = note.kind === "quote" ? (note.page ? `Quote, p. ${note.page}` : "Quote") : "Insight";
  return (
    <article className="card stack notecard" aria-label={`${kind} from ${note.mine ? "you" : note.author}`}>
      <div className="author">
        <Avatar avatarKey={note.avatar} name={note.author} size="sm" />
        <div><h3>{note.mine ? "You" : note.author}</h3><span className="mono">{kind}</span></div>
      </div>
      <p className="q">{note.kind === "quote" ? `“${note.text}”` : note.text}</p>
      <div className="row between" style={{ flexWrap: "nowrap", alignItems: "center" }}>
        <div className="stickers">
          {stickers.map((s) => (
            <button key={s.key} type="button" className="st" aria-pressed={s.mine} onClick={() => toggle(s.key)}
              aria-label={`${STICKER_NAME[s.key]}, ${s.count}`}>
              <StickerIcon k={s.key} /><span>{s.count}</span>
            </button>
          ))}
          <button type="button" className="st add" aria-expanded={picker} aria-controls={`pick-${note.id}`} aria-label="Add a sticker" onClick={() => setPicker((p) => !p)}>
            <Plus size={18} stroke={1.3} />
          </button>
        </div>
        {note.mine ? (
          confirm ? (
            <span className="row" style={{ gap: 12, flexWrap: "nowrap" }}>
              <TextLink onClick={remove}>Delete</TextLink>
              <TextLink onClick={() => setConfirm(false)} autoFocus>Keep</TextLink>
            </span>
          ) : (
            <button type="button" className="iconbtn" aria-label="Delete your note" onClick={() => setConfirm(true)}><Trash size={18} /></button>
          )
        ) : null}
      </div>
      {picker ? (
        <div className="stickers" id={`pick-${note.id}`} role="group" aria-label="Stickers">
          {STICKERS.map((k) => (
            <button key={k} type="button" className="st" aria-pressed={!!stickers.find((s) => s.key === k)?.mine} aria-label={STICKER_NAME[k]} onClick={() => toggle(k)}>
              <StickerIcon k={k} />
            </button>
          ))}
        </div>
      ) : null}
      {err ? <p className="error" role="alert">{err}</p> : null}
    </article>
  );
}
