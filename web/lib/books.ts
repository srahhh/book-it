import "server-only";
import { genreFromSubjects } from "./genre";

export type FoundBook = { title: string; author: string | null; cover: string | null };
export type BookDetails = FoundBook & {
  pages: number | null;
  genre: string | null;
  description: string | null;
  /** Where "View on …" goes: the pasted link from a book site, else the Open Library page. */
  source: string | null;
};

const UA = { "User-Agent": "BookIt/1.0 (book club app)" };
/** Drop a long marketing subtitle ("Atomic Habits: An Easy & Proven Way to…"); keep a short one ("Star Wars: Lost Stars"). */
const shortTitle = (t: string) => {
  const m = t.match(/^(.+?):\s+(.+)$/);
  return m && m[2].split(/\s+/).length >= 4 ? m[1].trim() : t;
};

const norm = (s: string) => s.toLowerCase().replace(/^(the|a|an)\s+/, "").replace(/[^\p{L}\p{N}]+/gu, " ").trim();
const coverUrl = (id?: number) => (id ? `https://covers.openlibrary.org/b/id/${id}-M.jpg` : null);

type Doc = { key: string; title: string; author_name?: string[]; cover_i?: number; number_of_pages_median?: number; subject?: string[] };
const FIELDS = "key,title,author_name,cover_i,number_of_pages_median,subject";

async function search(params: Record<string, string>): Promise<Doc[]> {
  try {
    const res = await fetch(`https://openlibrary.org/search.json?${new URLSearchParams({ ...params, fields: FIELDS, limit: "8", lang: "en" })}`, {
      headers: UA, signal: AbortSignal.timeout(4000), next: { revalidate: 86400 },
    });
    if (!res.ok) return [];
    return ((await res.json()) as { docs?: Doc[] }).docs ?? [];
  } catch { return []; }
}

/**
 * Look a title up on Open Library for its author and cover. Keeps the title as the member typed it,
 * and only trusts a result whose title matches, so a typo never brings back the wrong book's cover.
 * Never throws: with no match (or Open Library down) the book is saved as typed.
 */
export async function lookupBook(title: string, author?: string | null): Promise<FoundBook> {
  const typed = { title: title.trim(), author: author?.trim() || null, cover: null };
  if (!typed.title) return typed;
  const docs = await search(typed.author ? { title: typed.title, author: typed.author } : { title: typed.title });
  const want = norm(typed.title);
  const hit = docs.find((d) => norm(d.title) === want && d.cover_i) ?? docs.find((d) => norm(d.title) === want);
  if (!hit) return typed;
  return { title: typed.title, author: typed.author ?? hit.author_name?.[0] ?? null, cover: coverUrl(hit.cover_i) };
}

const NAMED: Record<string, string> = { nbsp: " ", amp: "&", quot: '"', apos: "'", lt: "<", gt: ">", rsquo: "\u2019", lsquo: "\u2018", rdquo: "\u201d", ldquo: "\u201c",
  mdash: "\u2014", ndash: "\u2013", hellip: "\u2026", bull: "\u2022", middot: "\u00b7", eacute: "\u00e9", egrave: "\u00e8", aacute: "\u00e1", oacute: "\u00f3", iacute: "\u00ed", uacute: "\u00fa", ntilde: "\u00f1", ouml: "\u00f6", uuml: "\u00fc", auml: "\u00e4", ccedil: "\u00e7", copy: "\u00a9", reg: "\u00ae", trade: "\u2122" };
/** Book sites send descriptions as HTML: tags off, every entity (&#xa0; &#8217; &rsquo; …) turned back into its character. */
const fromHtml = (h: string) => h
  .replace(/<br\s*\/?>/gi, "\n").replace(/<\/p>\s*/gi, "\n\n").replace(/<[^>]+>/g, "")
  .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
  .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
  .replace(/&([a-z]+);/gi, (m, n) => NAMED[n.toLowerCase()] ?? m)
  .replace(/\u00a0/g, " ");

const ENGLISH = new Set("the and of to with that for her his she he from this their was are who when into but not it by as at has have they them one".split(" "));
/** Apple and Open Library list translations under the same title and author: only English text belongs on a card. */
export function looksEnglish(text: string): boolean {
  const words = text.toLowerCase().match(/\p{L}+/gu)?.slice(0, 150) ?? [];
  if (words.length < 8) return true; // too short to tell
  return words.filter((w) => ENGLISH.has(w)).length / words.length >= 0.08;
}

/** Open Library descriptions are markdown with source notes and links tacked on; keep the plain prose. */
function cleanDescription(d: string): string | null {
  let text = fromHtml(d).replace(/\r/g, "")
    .split(/\n\s*(?:-{3,}|\(?\[?source\b|see also\b|contains\b:?|also contained in\b)/i)[0]
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")      // [text](link) → text
    .replace(/\[([^\]]+)\]\[\d*\]/g, "$1")       // [text][1] → text
    .replace(/^\s*\[\d+\]:.*$/gm, "")              // link references
    .replace(/^\s*[*_.…-]{2,}\s*$/gm, "")            // lines of just dots or rules
    .replace(/^\s*\(?this description (comes|is) from.*$/gim, "")
    .replace(/[ \t]+\n/g, "\n").replace(/\n{3,}/g, "\n\n").trim();
  // **bold**, *italic*, and the two nested: strip a layer at a time until none are left.
  for (let i = 0, prev = ""; i < 4 && prev !== text; i++) { prev = text; text = text.replace(/(\*\*|__|\*|_)(\S(?:.*?\S)?)\1/g, "$2"); }
  return text && looksEnglish(text) ? text.slice(0, 1800) : null;
}

async function describe(doc: Doc, source: string | null, title?: string): Promise<BookDetails> {
  let description: string | null = null;
  try {
    const res = await fetch(`https://openlibrary.org${doc.key}.json`, { headers: UA, signal: AbortSignal.timeout(4000), next: { revalidate: 86400 } });
    if (res.ok) {
      const w = (await res.json()) as { description?: string | { value: string } };
      const d = typeof w.description === "string" ? w.description : w.description?.value;
      // Open Library descriptions often end with source notes and links; keep the prose.
      description = d ? cleanDescription(d) : null;
    }
  } catch { /* no description */ }
  return {
    title: title ?? doc.title,
    author: doc.author_name?.[0] ?? null,
    cover: coverUrl(doc.cover_i),
    pages: doc.number_of_pages_median ?? null,
    genre: genreFromSubjects(doc.subject),
    description,
    source: source ?? `https://openlibrary.org${doc.key}`,
  };
}

// ---------------------------------------------------------------- matching titles

/** "Kin: Oprah's Book Club" / "Piranesi (Hardcover)" / "Circe (Circe, #1)" → the bare title, normalised. */
const bare = (t: string) => norm(t.replace(/\s*\([^)]*\)\s*$/, "").replace(/\s*:\s.*$/, ""));
/** Same title, give or take articles, punctuation and repeated words ("Tomorrow, Tomorrow…" ≈ "Tomorrow, and Tomorrow…"). */
function sameTitle(found: string, want: string): boolean {
  const a = bare(found), b = norm(want);
  if (!a || !b) return false;
  if (a === b || norm(found) === b) return true;
  const sa = new Set(a.split(" ")), sb = new Set(b.split(" "));
  return sa.size === sb.size && [...sa].every((w) => sb.has(w));
}
/** The author's surname appears in what was found. */
const sameAuthor = (found: string | undefined, want: string | null) =>
  !want || !!found && norm(found).includes(norm(want).split(" ").pop()!);

// ---------------------------------------------------------------- Apple Books: the best catalogue for new books

type Apple = { trackName: string; artistName?: string; artworkUrl100?: string; description?: string; genres?: string[]; trackViewUrl?: string };

async function apple(title: string, author: string | null): Promise<Apple | null> {
  try {
    const term = `${title} ${author ?? ""}`.trim();
    const res = await fetch(`https://itunes.apple.com/search?${new URLSearchParams({ term, media: "ebook", limit: "10" })}`, {
      headers: UA, signal: AbortSignal.timeout(4000), next: { revalidate: 86400 },
    });
    if (!res.ok) return null;
    const all = ((await res.json()) as { results?: Apple[] }).results ?? [];
    const ok = all.filter((r) => !/^(summary|study guide|analysis|workbook)\b/i.test(r.trackName));
    const same = ok.filter((r) => sameTitle(r.trackName, title) && sameAuthor(r.artistName, author) && r.artworkUrl100
      && !/\b(edici[oó]n en espa[nñ]ol|edition fran[cç]aise|deutsche ausgabe)\b/i.test(r.trackName));
    // Translations share the title and author; their cover and blurb are in another language.
    return same.find((r) => r.description && looksEnglish(fromHtml(r.description))) ?? null;
  } catch { return null; }
}

/** Page counts aren't in Apple's catalogue; Open Library usually has one. */
async function pagesFor(title: string, author: string | null): Promise<number | null> {
  const docs = await search(author ? { title, author } : { title });
  return docs.find((d) => sameTitle(d.title, title) && d.number_of_pages_median)?.number_of_pages_median ?? null;
}

/** Apple lists a book's main genre first, then looser ones; go by the first that says something. */
function appleGenre(genres: string[]): string | null {
  for (const g of genres) {
    if (/^(books|fiction & literature|fiction)$/i.test(g)) continue;
    const label = genreFromSubjects([g]);
    if (label && label !== "Nonfiction") return label;
  }
  return genreFromSubjects(genres.filter((g) => g !== "Books"));
}

async function fromApple(a: Apple, title: string, source: string | null): Promise<BookDetails> {
  const author = a.artistName ?? null;
  return {
    title: a.trackName.replace(/\s*:\s*[^:]*\b(novel|memoir|book club|pick|edition|thriller|mystery)\b[^:]*$/i, "").replace(/\s*\([^)]*\)\s*$/, "").trim() || title, // drop "(A Cozy Mystery—Book 2)"
    author,
    cover: a.artworkUrl100 ? a.artworkUrl100.replace(/\/\d+x\d+bb\.(jpg|png)$/, "/400x600bb.$1") : null,
    pages: await pagesFor(title, author),
    genre: appleGenre(a.genres ?? []),
    description: a.description ? cleanDescription(a.description) : null,
    source: source ?? a.trackViewUrl?.replace(/\?.*$/, "") ?? null,
  };
}

/** A title (and maybe author) → Apple Books first, then Open Library. */
async function byTitle(title: string, author: string | null, source: string | null): Promise<BookDetails | null> {
  const a = await apple(title, author);
  if (a) return fromApple(a, title, source);
  const docs = await search(author ? { title, author } : { title });
  const hit = docs.find((d) => sameTitle(d.title, title) && d.cover_i) ?? docs.find((d) => sameTitle(d.title, title));
  return hit ? describe(hit, source) : null;
}

// ---------------------------------------------------------------- Goodreads: the only link we read, for now

const isGoodreadsBook = (u: URL) => /(^|\.)goodreads\.com$/.test(u.hostname) && /^\/(en\/)?book\/show\/\d+/.test(u.pathname);
const unjson = (s: string) => { try { return JSON.parse(`"${s}"`) as string; } catch { return s; } };

/** Everything from the Goodreads page itself: its structured data, genres and summary. Null if Goodreads won't serve it. */
async function readGoodreads(url: URL): Promise<BookDetails | null> {
  try {
    const res = await fetch(url, { headers: { ...UA, Accept: "text/html" }, redirect: "follow", signal: AbortSignal.timeout(6000), cache: "no-store" });
    if (res.status !== 200 || !/(^|\.)goodreads\.com$/.test(new URL(res.url).hostname)) return null;
    const html = (await res.text()).slice(0, 1_500_000);
    const ld = html.match(/<script type="application\/ld\+json">([^<]+)<\/script>/)?.[1];
    if (!ld) return null;
    const j = JSON.parse(ld) as { name?: string; image?: string; numberOfPages?: number; author?: { name?: string }[] };
    if (!j.name) return null;
    const genres = [...html.matchAll(/"genre":\{"__typename":"Genre","name":"([^"]+)"/g)].map((m) => m[1]);
    const desc = html.match(/"description\(\{\\"stripped\\":true\}\)":"((?:[^"\\]|\\.)*)"/)?.[1];
    const cover = j.image && /^https:\/\/[^"'\s<>]+\.(jpg|jpeg|png)$/i.test(j.image) ? j.image : null;
    return {
      title: shortTitle(fromHtml(j.name).replace(/\s+/g, " ").replace(/\s*\([^)]*#\s*[\d.]+\)\s*$/, "").trim()), // drop "(Series, #1)"
      author: j.author?.[0]?.name ? fromHtml(j.author[0].name).replace(/\s+/g, " ").trim() : null,
      cover,
      pages: j.numberOfPages ?? null,
      genre: genreFromSubjects(genres),
      description: desc ? cleanDescription(unjson(desc)) : null,
      source: `https://www.goodreads.com${url.pathname}`.slice(0, 500),
    };
  } catch { return null; }
}

/** The words in a Goodreads address: …/book/show/50202953-piranesi → "piranesi". */
const slugWords = (u: URL) => {
  const slug = u.pathname.match(/\/book\/show\/\d+[-.]([^/?#]+)/)?.[1];
  return slug ? decodeURIComponent(slug).replace(/[-_.+]+/g, " ").trim() || null : null;
};

// ---------------------------------------------------------------- findBook

export type FindError = "not_found" | "unsupported_link" | "unreadable_link";

/**
 * Find a book from what a member pasted or typed. A Goodreads link is read from the page itself
 * (falling back to the words in its address); a title is looked up on Apple Books, then Open Library.
 * Other links aren't supported yet. Nothing found → an error, never a blank card.
 */
export async function findBook(input: string): Promise<BookDetails | FindError> {
  const text = input.trim().replace(/\s+/g, " ");
  let url: URL | null = null;
  try { url = new URL(/^https?:\/\//i.test(text) ? text : /^[\w-]+(\.[\w-]+)+\/\S*$/.test(text) ? `https://${text}` : ""); } catch { url = null; }

  if (!url) {
    // "James by Percival Everett" is a title and author; "Death by Chocolate" is just a title.
    const by = text.match(/^(.*?)\s+by\s+(.+)$/i);
    return (by ? await byTitle(by[1], by[2], null) : null) ?? (await byTitle(text, null, null)) ?? "not_found";
  }

  if (!isGoodreadsBook(url)) return "unsupported_link";
  const page = await readGoodreads(url);
  if (page) return page;
  const words = slugWords(url);
  const source = `https://www.goodreads.com${url.pathname}`.slice(0, 500);
  return (words ? await byTitle(words, null, source) : null) ?? "unreadable_link";
}

// ---------------------------------------------------------------- covers for books saved without one

/** Just a cover for a known title: Apple Books first (the widest catalogue), then Open Library with and without the author. */
export async function coverFor(title: string, author: string | null): Promise<string | null> {
  try {
    const term = `${title} ${author ?? ""}`.trim();
    const res = await fetch(`https://itunes.apple.com/search?${new URLSearchParams({ term, media: "ebook", limit: "10" })}`, {
      headers: UA, signal: AbortSignal.timeout(4000),
    });
    if (res.ok) {
      const all = ((await res.json()) as { results?: Apple[] }).results ?? [];
      const a = all.find((r) => r.artworkUrl100 && sameTitle(r.trackName, title) && sameAuthor(r.artistName, author)
        && !/^(summary|study guide|analysis|workbook)\b/i.test(r.trackName)
        && !/\b(edici[oó]n en espa[nñ]ol|edition fran[cç]aise|deutsche ausgabe)\b/i.test(r.trackName));
      if (a?.artworkUrl100) return a.artworkUrl100.replace(/\/\d+x\d+bb\.(jpg|png)$/, "/400x600bb.$1");
    }
  } catch { /* try Open Library */ }
  const queries: Record<string, string>[] = author ? [{ title, author }, { title }] : [{ title }];
  for (const q of queries) {
    const hit = (await search(q)).find((d) => sameTitle(d.title, title) && d.cover_i);
    if (hit) return coverUrl(hit.cover_i);
  }
  return null;
}
