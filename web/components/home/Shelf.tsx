"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { addPastRead } from "@/app/actions/books";
import type { ShelfBook } from "@/lib/home";
import { friendlyError, getSupabase } from "@/lib/supabase/client";
import { Button } from "../Button";
import { Chip } from "../Chip";
import { Cover } from "../Cover";
import { SortMenu } from "../SortMenu";
import { StarRow } from "../Stars";
import { TextLink } from "../TextLink";
import { ChevronLeft, ChevronRight, Plus } from "../icons";

const WORDS = ["No", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten"];
const sortKey = (t: string) => t.replace(/^(the|a|an)\s+/i, "");

type Sort = "recent" | "liked" | "hated" | "az";
const SORTS: [Sort, string][] = [["recent", "Most recent"], ["liked", "Most liked"], ["hated", "Most hated"], ["az", "A to Z"]];

/**
 * Nine to a page on phones (three rows of three); eight from 600px (four across). On desktop the shelf
 * runs the width of the page: two full rows of 4, 5, 6 or 8 across, depending on the window.
 */
function usePerPage() {
  const [per, setPer] = useState(9);
  useEffect(() => {
    const set = () => {
      const w = window.innerWidth;
      setPer(w >= 1700 ? 16 : w >= 1380 ? 12 : w >= 1180 ? 10 : w >= 960 ? 8 : w >= 600 ? 8 : 9);
    };
    set(); window.addEventListener("resize", set);
    return () => window.removeEventListener("resize", set);
  }, []);
  return per;
}

/**
 * What we've read: the warm riso band with the club's shelf. Most recent or A to Z, a page at a time.
 * Edit lets anyone take a book off (its notes go too, so it asks first); Add a book is for books read
 * before Book It.
 */
export function Shelf({ clubId, books, members, ratings }: {
  clubId: string; books: ShelfBook[]; members: { id: string; name: string }[]; ratings: Record<string, { average: number; n: number }>;
}) {
  const router = useRouter();
  const per = usePerPage();
  const [sort, setSort] = useState<Sort>("recent");
  const [page, setPage] = useState(0);
  const [editing, setEditing] = useState(false);
  const [confirm, setConfirm] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const [host, setHost] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [msg, setMsg] = useState("");

  // Books nobody has rated sit after the rated ones, whichever way round.
  const avg = (b: ShelfBook) => ratings[b.id]?.average;
  const list = sort === "az" ? [...books].sort((a, b) => sortKey(a.title).localeCompare(sortKey(b.title)))
    : sort === "liked" ? [...books].sort((a, b) => (avg(b) ?? -1) - (avg(a) ?? -1))
    : sort === "hated" ? [...books].sort((a, b) => (avg(a) ?? 9) - (avg(b) ?? 9))
    : books;
  const pages = Math.max(1, Math.ceil(list.length / per));
  const p = Math.min(page, pages - 1);
  const shown = list.slice(p * per, p * per + per);
  const n = books.length;

  // Fetch every cover on the shelf once the page is idle, so paging shows them straight away.
  useEffect(() => {
    const urls = [...new Set(books.map((b) => b.cover_url).filter((u): u is string => !!u))];
    const load = () => urls.forEach((u) => { const i = new Image(); i.decoding = "async"; i.src = u; });
    const w = window as Window & { requestIdleCallback?: (cb: () => void) => number };
    if (w.requestIdleCallback) w.requestIdleCallback(load); else setTimeout(load, 1500);
  }, [books]);

  async function remove(b: ShelfBook) {
    setBusy(true);
    const { error } = await getSupabase()!.from("past_reads").delete().eq("club_id", clubId).eq("book_id", b.id);
    setBusy(false); setConfirm(null);
    if (error) { setErr(friendlyError(error)); return; }
    setMsg(`Removed ${b.title}.`);
    router.refresh();
  }

  async function add(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const title = String(f.get("title") ?? "").trim();
    if (!title) { setErr("Add the book’s title."); document.getElementById("past-in")?.focus(); return; }
    setBusy(true); setErr("");
    const { error, title: added } = await addPastRead(clubId, title, String(f.get("when") ?? ""), host);
    setBusy(false);
    if (error) { setErr(friendlyError({ message: error })); return; }
    setAdding(false); setHost(null); setSort("recent"); setPage(0);
    setMsg(`Added ${added ?? title}.`);
    router.refresh();
  }

  const addLink = adding ? null : (
    <TextLink onClick={() => { setAdding(true); setErr(""); setMsg(""); }} icon={<Plus size={14} />}>Add a book</TextLink>
  );

  return (
    <section className="stack band on-dark" aria-labelledby="read-h">
      <div className="stack" style={{ gap: 8 }}>
        <h2 id="read-h">{n ? `The ${n < 11 ? WORDS[n] : n} ${n === 1 ? "book" : "books"} we’ve read` : "What we’ve read"}</h2>
        <p className="small">
          {n ? "Books show up here after each meeting."
            : "Nothing yet. Each book lands here after its meeting. Been meeting a while? Add the books you’ve already read."}
        </p>
      </div>

      {n ? (
        <div className="row shelfbar">
          <SortMenu label="Sort books" options={SORTS} value={sort} onChange={(k) => { setSort(k); setPage(0); }} />
          <div className="row shelfacts">
            <TextLink onClick={() => { setEditing((v) => !v); setConfirm(null); }} aria-pressed={editing}>{editing ? "Done" : "Edit"}</TextLink>
            {addLink}
          </div>
        </div>
      ) : null}

      {n ? (
        <ul className="shelf" style={{ "--cols": Math.ceil(per / 2) } as React.CSSProperties} aria-label={`Page ${p + 1} of ${pages}`}>
          {shown.map((b) => (
            <li key={b.id}>
              {editing ? (
                <div className="tile">
                  <Cover title={b.title} src={b.cover_url} />
                  <span>{b.title}</span>
                  {confirm === b.id ? (
                    <>
                      <span className="small">Its notes go too.</span>
                      <TextLink onClick={() => remove(b)} disabled={busy}>Yes, remove</TextLink>
                      <TextLink onClick={() => setConfirm(null)}>Keep</TextLink>
                    </>
                  ) : (
                    <TextLink onClick={() => setConfirm(b.id)} aria-label={`Remove ${b.title}`}>Remove</TextLink>
                  )}
                </div>
              ) : (
                <Link className="tile" href={`/notes?book=${b.id}&from=books`}>
                  <Cover title={b.title} src={b.cover_url} />
                  <span>{b.title}</span>
                  {ratings[b.id] ? <><StarRow avg={ratings[b.id].average} size={12} /><span className="sr-only">, {ratings[b.id].average.toFixed(1)} stars from the club. Notes</span></>
                    : <span className="sr-only">: notes</span>}
                </Link>
              )}
            </li>
          ))}
        </ul>
      ) : null}

      {pages > 1 ? (
        <div className="pager">
          <TextLink onClick={() => setPage(p - 1)} disabled={p === 0} icon={<ChevronLeft size={14} />} iconPosition="before" aria-label="Previous page">Previous</TextLink>
          <span className="small">Page {p + 1} of {pages}</span>
          <TextLink onClick={() => setPage(p + 1)} disabled={p >= pages - 1} icon={<ChevronRight size={14} />} aria-label="Next page">Next</TextLink>
        </div>
      ) : null}

      {adding ? (
        <form method="post" className="card stack" onSubmit={add} noValidate aria-label="Add a book we read">
          <div className="field">
            <label htmlFor="past-in" className="label">A book we read</label>
            <input type="text" id="past-in" name="title" placeholder="Type a title or paste a Goodreads link" autoComplete="off" autoFocus maxLength={300}
              aria-invalid={!!err || undefined} aria-describedby={err ? "past-err" : undefined} />
          </div>
          <div className="field">
            <label htmlFor="past-when" className="label">When (optional)</label>
            <input type="month" id="past-when" name="when" />
          </div>
          {members.length > 1 ? (
            <div className="field">
              <span className="label" id="past-host">Who hosted (optional)</span>
              <div className="row" role="group" aria-labelledby="past-host">
                {members.map((m) => <Chip key={m.id} pressed={host === m.id} onClick={() => setHost(host === m.id ? null : m.id)}>{m.name}</Chip>)}
              </div>
            </div>
          ) : null}
          {err ? <p className="small error" id="past-err" role="alert">{err}</p> : null}
          <div className="row" style={{ gap: 20 }}>
            <Button type="submit" disabled={busy} iconAfter={<Plus size={20} />}>{busy ? "Adding…" : "Add book"}</Button>
            <TextLink onClick={() => { setAdding(false); setHost(null); setErr(""); }}>Cancel</TextLink>
          </div>
        </form>
      ) : n ? null : <div className="self-start">{addLink}</div>}

      {err && !adding ? <p className="small" role="alert">{err}</p> : null}
      <p className="small sr-only" role="status">{msg}</p>
    </section>
  );
}
