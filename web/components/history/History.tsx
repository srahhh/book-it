"use client";

import Link from "next/link";
import { useState } from "react";
import type { HistMonth } from "@/lib/history";
import { Chip } from "../Chip";
import { Cover } from "../Cover";
import { TextLink } from "../TextLink";
import { ChevronLeft, ChevronRight, ExternalLink } from "../icons";

const gr = (b: { title: string; author: string | null }) => `https://www.goodreads.com/search?q=${encodeURIComponent(`${b.title} ${b.author ?? ""}`.trim())}`;

/** Every book we've ranked, a year at a time: All options or Winners only, and who suggested them. */
export function History({ months }: { months: HistMonth[] }) {
  const years = [...new Set(months.map((m) => m.year))];
  const [year, setYear] = useState(years[0]);
  const [picks, setPicks] = useState(false);
  const [who, setWho] = useState<string | null>(null);
  const yi = years.indexOf(year);
  const page = months.filter((m) => m.year === year);
  const all = page.flatMap((m) => m.books);
  const voted = all.filter((b) => !b.hand), picked = all.filter((b) => b.picked), people = new Set(voted.map((b) => b.by).filter(Boolean));
  const names = [...new Set(months.flatMap((m) => m.books.map((b) => b.by)).filter(Boolean) as string[])].sort((a, b) => (a === "You" ? -1 : b === "You" ? 1 : a.localeCompare(b)));
  const shown = page.map((m) => ({ ...m, books: m.books.filter((b) => (!picks || b.picked) && (!who || b.by === who)) })).filter((m) => m.books.length);
  const label = year === "Earlier" ? "Before Book It" : year;

  const pager = years.length < 2 ? null : (
    <nav className="pager" aria-label="Years">
      <TextLink icon={<ChevronLeft />} iconPosition="before" disabled={yi >= years.length - 1} onClick={() => setYear(years[yi + 1])} aria-label="Older year">Older</TextLink>
      <span className="small">{label}</span>
      <TextLink icon={<ChevronRight />} disabled={yi === 0} onClick={() => setYear(years[yi - 1])} aria-label="Newer year">Newer</TextLink>
    </nav>
  );
  return (
    <>
      <div className="stack" style={{ gap: 12 }}>
        <h2>{year === "Earlier" ? "Before Book It" : `In ${year}`}</h2>
        {voted.length ? (
          <div className="tally2">
            <div><b>{voted.length}</b><span className="small">suggested</span></div>
            <div><b>{picked.length}</b><span className="small">picked</span></div>
            <div><b>{people.size}</b><span className="small">{people.size === 1 ? "person" : "people"}</span></div>
          </div>
        ) : <p className="small">{picked.length} {picked.length === 1 ? "pick" : "picks"} from What we&rsquo;ve read. Votes counted in the app show every option and who suggested it.</p>}
      </div>
      <div className="stack" style={{ gap: 12 }}>
        <div className="row" role="group" aria-label="Show">
          <Chip pressed={!picks} onClick={() => setPicks(false)}>All options</Chip>
          <Chip pressed={picks} onClick={() => setPicks(true)}>Winners only</Chip>
        </div>
        {names.length > 1 ? (
          <div className="row" role="group" aria-label="Suggested by">
            <Chip pressed={!who} onClick={() => setWho(null)}>Everyone</Chip>
            {names.map((n) => <Chip key={n} pressed={who === n} onClick={() => setWho(n)}>{n}</Chip>)}
          </div>
        ) : null}
      </div>
      {pager}
      {shown.length ? (
        <div className="masonry">
          {shown.map((m) => (
            <section key={m.key} className="card stack hist" aria-labelledby={`h-${m.key}`}>
              <div className="row between" style={{ alignItems: "baseline" }}>
                <h2 id={`h-${m.key}`}>{m.label}</h2>
                <span className="mono">{m.sub}</span>
              </div>
              <ol>
                {m.books.map((b) => (
                  <li key={b.id}>
                    <Cover title={b.title} src={b.cover_url} width={44} />
                    <div className="t">
                      <a href={gr(b)} target="_blank" rel="noopener noreferrer">
                        {b.title}<span className="xi" aria-hidden="true"><ExternalLink size={10} /></span><span className="sr-only"> (opens Goodreads in a new tab)</span>
                      </a>
                      <span className="small">{[b.author, b.by ? `from ${b.by}` : b.hand ? "Added to What we’ve read" : null].filter(Boolean).join(" · ")}</span>
                    </div>
                    {b.picked ? (
                      <div className="pick">
                        <span className="won">Picked</span>
                        {b.notes ? <Link className="link" href={`/notes?book=${b.id}&from=history`}>Our notes</Link> : null}
                      </div>
                    ) : null}
                  </li>
                ))}
              </ol>
            </section>
          ))}
        </div>
      ) : <p className="small">Nothing matches in {label}. Try everyone or all options{years.length > 1 ? ", or another year" : ""}.</p>}
      {pager}
    </>
  );
}
