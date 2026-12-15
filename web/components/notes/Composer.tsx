"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { friendlyError, getSupabase } from "@/lib/supabase/client";
import { Button } from "../Button";
import { Chip } from "../Chip";
import { TextLink } from "../TextLink";
import { Pen } from "../icons";

const EMOJI = ["😭", "😂", "🥲", "😍", "🤯", "🔥", "💛", "👏", "🍷", "📚", "✨", "🙃"];

/** Add an insight or a quote (with an optional page) to this book's notes. */
export function Composer({ clubId, bookId, memberId }: { clubId: string; bookId: string; memberId: string }) {
  const router = useRouter();
  const [kind, setKind] = useState<"insight" | "quote">("insight");
  const [text, setText] = useState("");
  const [page, setPage] = useState("");
  const [emoji, setEmoji] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [saved, setSaved] = useState<string | null>(null);
  const ta = useRef<HTMLTextAreaElement>(null);

  function putEmoji(e: string) {
    const t = ta.current!;
    const i = t.selectionStart ?? text.length, j = t.selectionEnd ?? i;
    setText(text.slice(0, i) + e + text.slice(j));
    requestAnimationFrame(() => { t.focus(); t.setSelectionRange(i + e.length, i + e.length); });
  }

  async function post(ev: React.FormEvent) {
    ev.preventDefault();
    const body = text.trim();
    if (!body) { setErr(kind === "quote" ? "Add the line you want to keep." : "Write what stuck with you."); ta.current?.focus(); return; }
    const pg = kind === "quote" ? parseInt(page.replace(/\D/g, ""), 10) : NaN;
    setBusy(true); setErr(null); setSaved(null);
    const { error } = await getSupabase()!.from("notes").insert({
      club_id: clubId, book_id: bookId, member_id: memberId, kind, text: body.slice(0, 2000),
      page: pg > 0 && pg < 100000 ? pg : null,
    });
    setBusy(false);
    if (error) { setErr(friendlyError(error)); return; }
    setText(""); setPage(""); setEmoji(false); setSaved("Added to the book.");
    router.refresh();
  }

  return (
    <form method="post" className="card stack composer" onSubmit={post} aria-labelledby="kind-l">
      <div className="stack" style={{ gap: 12 }}>
        <h2 className="lbl2" id="kind-l">Add a quote or a thought</h2>
        <div className="row" role="group" aria-label="Kind of note">
          <Chip pressed={kind === "insight"} onClick={() => setKind("insight")}>Insight</Chip>
          <Chip pressed={kind === "quote"} onClick={() => setKind("quote")}>Quote</Chip>
        </div>
      </div>
      <div className="stack" style={{ gap: 8 }}>
        <label htmlFor="note-in">Your note</label>
        <textarea id="note-in" ref={ta} rows={3} maxLength={2000} value={text} onChange={(e) => { setText(e.target.value); setErr(null); setSaved(null); }}
          placeholder={kind === "quote" ? "The line you underlined" : "What you can’t stop thinking about"}
          aria-invalid={!!err || undefined} aria-describedby={err ? "note-err" : undefined} />
        <TextLink className="self-start" onClick={() => setEmoji((v) => !v)} aria-expanded={emoji} aria-controls="emo-row">Add an emoji</TextLink>
        {emoji ? (
          <div className="stickers" id="emo-row" role="group" aria-label="Emoji">
            {EMOJI.map((e) => <button key={e} type="button" className="st emo" aria-label={`Add ${e}`} onClick={() => putEmoji(e)}>{e}</button>)}
          </div>
        ) : null}
      </div>
      {kind === "quote" ? (
        <div className="stack" style={{ gap: 8 }}>
          <label htmlFor="note-page">Page (optional)</label>
          <input type="text" id="note-page" inputMode="numeric" maxLength={5} value={page} onChange={(e) => setPage(e.target.value)} style={{ maxWidth: 120 }} />
        </div>
      ) : null}
      {err ? <p className="error" id="note-err" role="alert">{err}</p> : null}
      <Button type="submit" wide disabled={busy} iconAfter={<Pen size={20} stroke={2} />}>{busy ? "Adding…" : "Add to the book"}</Button>
      <p className="small" role="status">{saved}</p>
    </form>
  );
}
