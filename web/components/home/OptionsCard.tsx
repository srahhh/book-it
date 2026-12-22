import Link from "next/link";
import type { Book } from "@/lib/club";
import { Button } from "../Button";
import { Card } from "../Card";
import { Cover } from "../Cover";
import { TextLink } from "../TextLink";
import { Pen } from "../icons";
import { ShareBook } from "./ShareBook";

const WORDS = ["No", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten"];

/**
 * Book options on Home: the shortlist for the next meeting's book. With nothing booked there's no
 * shortlist; once the count is official it shows the winner.
 */
/** The book the club is reading for this meeting: "January's book", with notes and a note to share. */
export function ReadingCard({ clubId, month, book }: { clubId: string; month: string; book: Book }) {
  return (
    <Card className="stack vote" aria-labelledby="read-h">
      <h2 id="read-h">{month}&rsquo;s book</h2>
      <Link className="book tobook" href={`/notes?book=${book.id}`} aria-label={`${book.title}: notes`}>
        <Cover title={book.title} src={book.cover_url} width={72} />
        <div className="stack"><h3>{book.title}</h3>{book.author ? <p className="small">{book.author}</p> : null}</div>
      </Link>
      <div className="row links">
        <TextLink href={`/notes?book=${book.id}`} icon={<Pen />}>Add notes</TextLink>
        <ShareBook clubId={clubId} month={month} title={book.title} author={book.author} />
      </div>
    </Card>
  );
}

export function OptionsCard({ clubId, booked, month, day, hostName, options, ranked, official }: {
  clubId: string;
  booked: boolean;
  /** The month the options are for (the meeting after this one). */
  month: string;
  /** This meeting's day, "Friday, January 15", when the ranking closes. */
  day: string;
  /** Who adds the options: "You" or the host's name. */
  hostName: string;
  options: Book[];
  ranked: boolean;
  official: Book | null;
}) {
  if (!booked) {
    return (
      <Card className="stack vote" aria-labelledby="opts-h">
        <h2 id="opts-h">Book options</h2>
        <p className="small">Book options and the bring list open up once the next meeting is booked.</p>
      </Card>
    );
  }
  if (official) {
    return (
      <Card className="stack vote" aria-labelledby="opts-h">
        <h2 id="opts-h">{month}&rsquo;s book</h2>
        <Link className="book tobook" href={`/notes?book=${official.id}`} aria-label={`${official.title}: notes`}>
          <Cover title={official.title} src={official.cover_url} width={72} />
          <div className="stack"><h3>{official.title}</h3>{official.author ? <p className="small">{official.author}</p> : null}</div>
        </Link>
        <div className="row links">
          <TextLink href={`/notes?book=${official.id}`} icon={<Pen />}>Add notes</TextLink>
          <ShareBook clubId={clubId} month={month} title={official.title} author={official.author} />
        </div>
      </Card>
    );
  }
  const n = options.length;
  return (
    <Card className="stack vote" aria-labelledby="opts-h">
      <h2 id="opts-h">{n ? `${WORDS[n] ?? n} book option${n === 1 ? "" : "s"} for ${month}` : `Book options for ${month}`}</h2>
      {n ? (
        <>
          <p className="small">{hostName} picked {n === 1 ? "this" : "these"}. {n > 1 ? `Rank before ${day}.` : "A vote needs at least two."}</p>
          <div className="strip" style={{ "--n": Math.min(n, 5) } as React.CSSProperties}>
            {options.map((b) => (
              <Link key={b.id} href={`/vote?book=${b.id}`} scroll={false} className="tobook" aria-label={`${b.title} on the shortlist`}>
                <Cover title={b.title} src={b.cover_url} width={72} />
              </Link>
            ))}
          </div>
          <div className="row">
            <Button href="/vote" variant="secondary">Explore options</Button>
            {n < 2 ? null : ranked ? <span className="mono">Your ranking is in</span> : <Button href="/vote/rank">Rank now</Button>}
          </div>
        </>
      ) : (
        <>
          <p className="small">No options yet. The host usually adds a few before the meeting on {day}.</p>
          <Button href="/vote" variant="secondary" className="self-start">Add options</Button>
        </>
      )}
    </Card>
  );
}
