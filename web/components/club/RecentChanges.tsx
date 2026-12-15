"use client";

import { useState } from "react";
import { Card } from "../Card";
import { TextLink } from "../TextLink";
import { ChevronLeft, ChevronRight } from "../icons";

const PER = 10;

/** What anyone changed in the club, newest first, ten to a page. */
export function RecentChanges({ log }: { log: { id: string; text: string; day: string }[] }) {
  const [page, setPage] = useState(0);
  const pages = Math.max(1, Math.ceil(log.length / PER));
  const p = Math.min(page, pages - 1);
  return (
    <section className="stack" aria-labelledby="log-h">
      <h2 id="log-h">Recent changes</h2>
      {log.length ? (
        <Card className="claims log">
          <ul>
            {log.slice(p * PER, p * PER + PER).map((a) => (
              <li key={a.id} className="claim">
                <p className="what">{a.text}</p>
                <span className="mono">{a.day}</span>
              </li>
            ))}
          </ul>
        </Card>
      ) : <p className="small">Nothing yet. Changes anyone makes to the club show up here, with their name.</p>}
      {pages > 1 ? (
        <nav className="pager" aria-label="Recent changes pages">
          <TextLink onClick={() => setPage(p - 1)} disabled={p === 0} icon={<ChevronLeft size={14} />} iconPosition="before" aria-label="Previous page">Previous</TextLink>
          <span className="small" role="status">Page {p + 1} of {pages}</span>
          <TextLink onClick={() => setPage(p + 1)} disabled={p >= pages - 1} icon={<ChevronRight size={14} />} aria-label="Next page">Next</TextLink>
        </nav>
      ) : null}
    </section>
  );
}
