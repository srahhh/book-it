"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { genreKey } from "@/lib/genre";
import { friendlyError, getSupabase } from "@/lib/supabase/client";
import type { OptionBook } from "@/lib/vote";
import { Avatar } from "../Avatar";
import { Cover } from "../Cover";
import { OptionTalk, type Talk } from "./OptionTalk";
import { TextLink } from "../TextLink";
import { ExternalLink, Trash } from "../icons";

const SITE: [RegExp, string][] = [
  [/goodreads\.com$/, "Goodreads"], [/bookshop\.org$/, "Bookshop.org"], [/thestorygraph\.com$/, "StoryGraph"],
  [/amazon\./, "Amazon"], [/barnesandnoble\.com$/, "Barnes & Noble"], [/libbyapp\.com$/, "Libby"],
  [/overdrive\.com$/, "OverDrive"], [/bibliocommons\.com$/, "your library"], [/worldcat\.org$/, "WorldCat"],
  [/openlibrary\.org$/, "Open Library"], [/books\.google\./, "Google Books"], [/books\.apple\.com$/, "Apple Books"],
];
function linkOut(b: OptionBook["book"]) {
  if (b.source_url) {
    try { const h = new URL(b.source_url).hostname.replace(/^www\./, ""); return { href: b.source_url, site: SITE.find(([re]) => re.test(h))?.[1] ?? h }; }
    catch { /* fall through */ }
  }
  return { href: `https://www.goodreads.com/search?q=${encodeURIComponent(`${b.title} ${b.author ?? ""}`.trim())}`, site: "Goodreads" };
}

/** A book on the shortlist: cover, title, author and pages, genre, summary, the host's note, and a link out. */
export function BookCard({ option, hostName, hostAvatar, canRemove, meId, isHost, talk, settled }: {
  option: OptionBook; hostName: string; hostAvatar: string | null; canRemove: boolean;
  meId: string; isHost: boolean; talk: Talk; settled: boolean;
}) {
  const router = useRouter();
  const b = option.book;
  const [more, setMore] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const [err, setErr] = useState("");
  const long = (b.description?.length ?? 0) > 220;
  const out = linkOut(b);

  async function remove() {
    const { error } = await getSupabase()!.from("options").delete().eq("id", option.id);
    if (error) { setErr(friendlyError(error)); return; }
    router.refresh();
  }

  return (
    <article className="card stack bookcard" id={`opt-${option.id}`} data-book={option.book.id} tabIndex={-1} aria-labelledby={`bt-${option.id}`}>
      <div className="book">
        <Cover title={b.title} src={b.cover_url} width={84} />
        <div className="stack">
          <h3 id={`bt-${option.id}`}>{b.title}</h3>
          {b.author || b.pages ? <p className="small">{[b.author, b.pages ? `${b.pages} pages` : null].filter(Boolean).join(" · ")}</p> : null}
          {b.genre ? <span><span className="genre genre--tilt" style={{ background: `var(--genre-${genreKey(b.genre)})` }}>{b.genre}</span></span> : null}
        </div>
      </div>
      {b.description ? (
        <div className="stack" style={{ gap: 6 }}>
          <p className={`blurb small${more ? " open" : ""}`} id={`bl-${option.id}`}>{more ? b.description : b.description.replace(/\s*\n+\s*/g, " ")}</p>
          {long ? <TextLink className="self-start" onClick={() => setMore((m) => !m)} aria-expanded={more} aria-controls={`bl-${option.id}`}>{more ? "Less" : "More"}</TextLink> : null}
        </div>
      ) : null}
      {option.note ? (
        <p className="note"><Avatar avatarKey={option.addedBy ? option.addedByAvatar : hostAvatar} name={option.addedBy ?? hostName} size="sm" /><span><b>{option.addedBy ?? hostName} says:</b> {option.note}</span></p>
      ) : null}
      <OptionTalk optionId={option.id} title={b.title} meId={meId} isHost={isHost} hostName={hostName} talk={talk} settled={settled} />
      <div className="row between">
        <TextLink href={out.href} external icon={<ExternalLink />}>View on {out.site}<span className="sr-only"> (opens in a new tab)</span></TextLink>
        {canRemove ? (
          confirm ? (
            <span className="row" style={{ gap: 16 }}>
              <TextLink onClick={remove}>Remove</TextLink>
              <TextLink onClick={() => setConfirm(false)} autoFocus>Keep</TextLink>
            </span>
          ) : (
            <button type="button" className="iconbtn" onClick={() => setConfirm(true)} aria-label={`Remove ${b.title} from the shortlist`}><Trash /></button>
          )
        ) : null}
      </div>
      {err ? <p className="small error" role="alert">{err}</p> : null}
    </article>
  );
}
