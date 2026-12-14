"use client";

import { useRouter } from "next/navigation";
import { useRef, useState, type FormEvent } from "react";
import { addOption } from "@/app/actions/books";
import { friendlyError } from "@/lib/supabase/client";
import { Button } from "../Button";
import { Plus } from "../icons";

/** The host's box: paste a link or type a title, add an optional note. */
export function AddOption({ meetingId, count, max }: { meetingId: string; count: number; max: number }) {
  const router = useRouter();
  const form = useRef<HTMLFormElement>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [msg, setMsg] = useState("");

  async function add(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const input = String(f.get("book") ?? "").trim();
    if (!input) { setErr("Paste a link or type a title."); document.getElementById("add-book")?.focus(); return; }
    setBusy(true); setErr(""); setMsg("");
    const { error } = await addOption(meetingId, input, String(f.get("note") ?? ""));
    setBusy(false);
    if (error) { setErr(friendlyError({ message: error })); document.getElementById("add-book")?.focus(); return; }
    form.current?.reset();
    setMsg("Added to the shortlist.");
    router.refresh();
  }

  return (
    <form method="post" ref={form} className="stack" onSubmit={add} noValidate aria-labelledby="add-h">
      <h2 id="add-h">Add another option · {count} of {max}</h2>
      <input type="text" id="add-book" name="book" aria-label="Book link or title" placeholder="Paste a Goodreads link or type a title"
        autoComplete="off" aria-invalid={!!err || undefined} aria-describedby={err ? "add-err add-help" : "add-help"} />
      <p className="small" id="add-help">Paste a Goodreads link, or type the title (add “by” and the author if it’s a common one). We fill in the cover, genre and summary.</p>
      <textarea id="add-note" name="note" rows={3} maxLength={500} aria-label="Note for the club (optional)" placeholder="Include a note (optional)" />
      {err ? <p className="small error" id="add-err" role="alert">{err}</p> : null}
      <Button type="submit" className="self-start" disabled={busy} iconAfter={<Plus size={20} />}>{busy ? "Looking it up…" : "Add this book"}</Button>
      <p className="sr-only" role="status">{msg}</p>
    </form>
  );
}
