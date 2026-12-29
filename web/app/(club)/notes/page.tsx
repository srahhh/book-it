import { redirect } from "next/navigation";
import { preload } from "react-dom";
import { AppBar } from "@/components/AppBar";
import { Cover } from "@/components/Cover";
import { Gate } from "@/components/Gate";
import { TextLink } from "@/components/TextLink";
import { ChevronLeft, ChevronRight } from "@/components/icons";
import { Composer } from "@/components/notes/Composer";
import { LiveNotes } from "@/components/notes/LiveNotes";
import { NoteCard, type Note } from "@/components/notes/NoteCard";
import { RatePick, StarRow } from "@/components/Stars";
import { STICKERS, isSticker, type StickerKey } from "@/components/notes/stickers";
import { getClubHome, type Book } from "@/lib/club";
import { monthAfter } from "@/lib/dates";
import { getRatings } from "@/lib/ratings";
import { getServerSupabase } from "@/lib/supabase/server";

export const metadata = { title: "Notes · Book It" };
export const dynamic = "force-dynamic";

type Entry = { book: Book; tag: string };

/**
 * One notes page per book, opening on the book being read. Older/Newer step back through the shelf.
 * Anyone can add an insight or a quote, put stickers on notes, and delete their own.
 */
export default async function NotesPage({ searchParams }: { searchParams: Promise<{ book?: string; from?: string }> }) {
  const home = await getClubHome();
  if (!home) redirect("/start");
  const { club, me, meeting } = home;
  const sb = (await getServerSupabase())!;

  const { data: shelf } = await sb.from("past_reads")
    .select("read_on, created_at, added_by_hand, host:members!past_reads_hosted_by_fkey(name), book:books(id, title, author, cover_url)")
    .eq("club_id", club.id).order("read_on", { ascending: false, nullsFirst: false }).order("created_at", { ascending: false });
  // The official pick comes first: as soon as the vote is official, it's the book everyone starts reading.
  const { data: count } = meeting
    ? await sb.from("counts").select("confirmed_at, winner:books!counts_winner_book_id_fkey(id, title, author, cover_url)").eq("meeting_id", meeting.id).maybeSingle()
    : { data: null };
  const pick = count?.confirmed_at ? (count.winner as unknown as Book | null) : null;
  const seq: Entry[] = [];
  if (pick && pick.id !== meeting?.book?.id) seq.push({ book: pick, tag: meeting?.book ? `Picked for ${monthAfter(meeting.starts_at, club.timezone)}` : "Reading now" });
  if (meeting?.book) seq.push({ book: meeting.book, tag: pick ? "Up for discussion" : "Reading now" });
  // "April 2026 · Ariel hosted": the month it was read (when known), then who hosted it.
  const monthOf = (d: string) => { const [y, m] = d.split("-").map(Number); return new Date(y, m - 1, 1).toLocaleDateString("en-US", { month: "long", year: "numeric" }); };
  for (const r of (shelf ?? []) as unknown as { read_on: string | null; added_by_hand: boolean; host: { name: string } | null; book: Book }[]) {
    if (seq.some((e) => e.book.id === r.book.id)) continue;
    const who = r.host ? `${r.host.name === me.name ? "You" : r.host.name} hosted` : r.read_on ? null : "Added by hand";
    seq.push({ book: r.book, tag: [r.read_on ? monthOf(r.read_on) : null, who].filter(Boolean).join(" · ") });
  }
  if (!seq.length) {
    return <Gate title="No books yet" text="Notes appear once the club has a book: choose the one you're reading, or add one you've read to the shelf." href="/" label="Go to home" art="notes" />;
  }

  const { book: want, from } = await searchParams;
  // Past picks opened from Ranked history stand on their own, with a way back.
  const solo = from === "history" && seq.some((e) => e.book.id === want);
  const idx = Math.max(0, seq.findIndex((e) => e.book.id === want));
  const { book, tag } = seq[idx];

  const { data } = await sb.from("notes")
    .select("id, kind, page, text, tags, created_at, member_id, member:members!notes_member_id_fkey(name, avatar_key), reactions:note_reactions(sticker_key, member_id)")
    .eq("club_id", club.id).eq("book_id", book.id).order("created_at");
  const notes: Note[] = ((data ?? []) as unknown as {
    id: string; kind: "insight" | "quote"; page: number | null; text: string; tags: string[] | null; member_id: string;
    member: { name: string; avatar_key: string | null } | null; reactions: { sticker_key: StickerKey; member_id: string }[];
  }[]).map((n) => ({
    id: n.id, kind: n.kind, page: n.page, text: n.text, tags: (n.tags ?? []).filter(isSticker),
    author: n.member?.name ?? "Someone", avatar: n.member?.avatar_key ?? null, mine: n.member_id === me.id,
    stickers: STICKERS.map((k) => {
      const rs = n.reactions.filter((r) => r.sticker_key === k);
      return { key: k, count: rs.length, mine: rs.some((r) => r.member_id === me.id) };
    }).filter((s) => s.count > 0),
  }));

  const r = await getRatings(club.id, me.id);
  const clubStars = r.byBook.get(book.id);
  const older = seq[idx + 1], newer = seq[idx - 1];
  // Fetch the covers one step either way, so Older/Newer open with the right cover already there.
  for (const s of [older, newer, seq[idx + 2], seq[idx - 2]]) if (s?.book.cover_url) preload(s.book.cover_url, { as: "image" });
  return (
    <main className="slim">
      <LiveNotes clubId={club.id} />
      <AppBar back={solo ? { href: "/vote/history", label: "all shortlisted" } : { href: from === "home" ? "/" : "/books", label: from === "home" ? "home" : "books" }} />
      {seq.length > 1 && !solo ? (
        <nav className="pager" aria-label="Books">
          {older ? <TextLink href={`/notes?book=${older.book.id}`} icon={<ChevronLeft />} iconPosition="before">Older</TextLink>
            : <TextLink disabled icon={<ChevronLeft />} iconPosition="before">Older</TextLink>}
          <span className="small">{seq.length - idx} of {seq.length}</span>
          {newer ? <TextLink href={`/notes?book=${newer.book.id}`} icon={<ChevronRight />}>Newer</TextLink>
            : <TextLink disabled icon={<ChevronRight />}>Newer</TextLink>}
        </nav>
      ) : null}
      <div className="book nbook">
        <div className="stack">
          <span className="tag">{tag}</span>
          <h1>{book.title}</h1>
          {book.author ? <p className="small">{book.author}</p> : null}
        </div>
        <Cover title={book.title} src={book.cover_url} width={84} />
      </div>
      <div className="rate stack" style={{ gap: 8 }}>
        <div className="row" style={{ gap: 12, alignItems: "center" }}>
          <span className="lbl2">Your rating</span>
          <RatePick key={book.id} clubId={club.id} memberId={me.id} bookId={book.id} title={book.title} mine={r.myStars.get(book.id) ?? 0} />
        </div>
        <p className="small">{clubStars ? <><StarRow avg={clubStars.average} /> <b>{clubStars.average.toFixed(1)}</b> from the club · {clubStars.n} {clubStars.n === 1 ? "rating" : "ratings"}</>
          : "No ratings yet. Only the club’s average shows, never who gave what."}</p>
      </div>
      <div className="row between">
        <h2>What stuck with us</h2>
        <span className="mono">{notes.length} {notes.length === 1 ? "note" : "notes"}</span>
      </div>
      {notes.length ? null : (
        <>
          <div className="illo" style={{ backgroundImage: "url(/assets/illo/notes.webp)" }} aria-hidden="true" />
          <p>No notes yet. Add the first line that stuck with you, or a thought you want to bring up.</p>
        </>
      )}
      {notes.map((n) => <NoteCard key={n.id} note={n} meId={me.id} />)}
      <Composer key={book.id} clubId={club.id} bookId={book.id} memberId={me.id} />
    </main>
  );
}
