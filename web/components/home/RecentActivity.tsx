import Link from "next/link";
import type { Book } from "@/lib/club";
import { Avatar } from "../Avatar";
import { Button } from "../Button";
import { Cover } from "../Cover";
import { RatePick } from "../Stars";
import { TextLink } from "../TextLink";
import { ArrowRight } from "../icons";
import { STICKER_LABEL, StickerIcon, type StickerKey } from "../notes/stickers";

export type ActivityNote = {
  id: string; bookId: string; kind: "insight" | "quote"; page: number | null; text: string; tags: StickerKey[];
  author: string; avatar: string | null; mine: boolean;
};

/**
 * Home: Recent activity on the warm riso band. The newest notes from the group, newest book first: up to three,
 * and if the newest book has fewer, the book before fills in under it. Each book links to all its notes.
 * The day before book club it asks for your stars first, then for a note; with no notes yet, it asks for the first one.
 */
export function RecentActivity({ books, notes, now, eve, rate }: {
  /** The current book, then the shelf, most recent first. */
  books: { book: Book; tag: string }[];
  notes: ActivityNote[]; // newest first
  now: Book | null;
  eve: boolean;
  rate: { clubId: string; memberId: string; mine: number } | null;
}) {
  const groups: { book: Book; tag: string; ns: ActivityNote[]; all: number }[] = [];
  let left = 3;
  for (const b of books) {
    if (!left) break;
    const all = notes.filter((n) => n.bookId === b.book.id);
    if (all.length) { groups.push({ ...b, ns: all.slice(0, left), all: all.length }); left -= Math.min(left, all.length); }
  }
  const mineIn = !!now && notes.some((n) => n.bookId === now.id && n.mine);
  const showRate = eve && !!now && !!rate && !rate.mine;
  const showNote = !!now && !mineIn && (eve || !groups.length);
  const kind = (n: ActivityNote) => (n.kind === "quote" ? (n.page ? `Quote, p. ${n.page}` : "Quote") : n.text ? "Insight" : "Reacted");

  return (
    <section className="stack band on-dark recent" aria-labelledby="ra-h">
      <div className="stack" style={{ gap: 8 }}>
        <h2 id="ra-h">Recent activity</h2>
        <p className="small">The latest thoughts from the group.</p>
      </div>
      {showRate && now && rate ? (
        <div className="card stack ract nudge">
          <div className="row" style={{ gap: 14, alignItems: "center", flexWrap: "nowrap" }}>
            <Cover title={now.title} src={now.cover_url} width={44} />
            <div className="stack" style={{ gap: 2 }}><span className="mono">Book club is tomorrow</span><h3>How many stars for {now.title}?</h3></div>
          </div>
          <RatePick clubId={rate.clubId} memberId={rate.memberId} bookId={now.id} title={now.title} mine={0} />
          <p className="small">Only the club&rsquo;s average shows. You can change it after you meet.</p>
        </div>
      ) : null}
      {showNote && now ? (
        <div className="card stack ract nudge">
          <div className="stack" style={{ gap: 6 }}>
            <span className="mono">{eve ? "Before tomorrow" : "No notes yet"}</span>
            <h3>{groups.length ? `Anything stick with you in ${now.title}?` : `Be the first to say something about ${now.title}`}</h3>
            <p className="small">A line, a quote, a question for the group. It&rsquo;ll be here when you meet.</p>
          </div>
          <Button href={`/notes?book=${now.id}&from=home`} className="self-start">Add a note</Button>
        </div>
      ) : null}
      {groups.map((g) => (
        <div key={g.book.id} className="card stack ract">
          <div className="row" style={{ gap: 14, alignItems: "center", flexWrap: "nowrap" }}>
            <Link href={`/notes?book=${g.book.id}&from=home`} className="rcover" aria-label={`Notes on ${g.book.title}`}><Cover title={g.book.title} src={g.book.cover_url} width={44} /></Link>
            <div className="stack" style={{ gap: 2 }}><span className="mono">{g.tag}</span><h3>{g.book.title}</h3></div>
          </div>
          {g.ns.map((n) => (
            <div key={n.id} className="author ranote">
              <Avatar avatarKey={n.avatar} name={n.author} size="sm" />
              <div className="stack" style={{ gap: 4 }}>
                <p><b>{n.mine ? "You" : n.author}</b> <span className="mono">{kind(n)}</span></p>
                {n.text ? <p className="q">{n.kind === "quote" ? `“${n.text}”` : n.text}</p> : null}
                {n.tags.length ? <ul className="mytags">{n.tags.map((t) => <li key={t} className="mytag"><StickerIcon k={t} />{STICKER_LABEL[t]}</li>)}</ul> : null}
              </div>
            </div>
          ))}
          <TextLink className="self-start" href={`/notes?book=${g.book.id}&from=home`} icon={<ArrowRight size={14} />}>
            {g.all === 1 ? "See the note" : `See all ${g.all} notes`}
          </TextLink>
        </div>
      ))}
      {!groups.length && !showNote ? <p className="small">No notes yet.</p> : null}
    </section>
  );
}
