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
const norm = (s: string) => s.toLowerCase().replace(/^(the|a|an)\s+/, "").replace(/[^\p{L}\p{N}]+/gu, " ").trim();
const coverUrl = (id?: number) => (id ? `https://covers.openlibrary.org/b/id/${id}-M.jpg` : null);

type Doc = { key: string; title: string; author_name?: string[]; cover_i?: number; number_of_pages_median?: number; subject?: string[] };
const FIELDS = "key,title,author_name,cover_i,number_of_pages_median,subject";

async function search(params: Record<string, string>): Promise<Doc[]> {
  try {
    const res = await fetch(`https://openlibrary.org/search.json?${new URLSearchParams({ ...params, fields: FIELDS, limit: "8" })}`, {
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

/** Open Library descriptions are markdown with source notes and links tacked on; keep the plain prose. */
function cleanDescription(d: string): string | null {
  let text = d.replace(/\r/g, "")
    .split(/\n\s*(?:-{3,}|\(?\[?source\b|see also\b|contains\b:?|also contained in\b)/i)[0]
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")      // [text](link) → text
    .replace(/\[([^\]]+)\]\[\d*\]/g, "$1")       // [text][1] → text
    .replace(/^\s*\[\d+\]:.*$/gm, "")              // link references
    .replace(/^\s*[*_.…-]{2,}\s*$/gm, "")            // lines of just dots or rules
    .replace(/^\s*\(?this description (comes|is) from.*$/gim, "")
    .replace(/[ \t]+\n/g, "\n").replace(/\n{3,}/g, "\n\n").trim();
  // **bold**, *italic*, and the two nested: strip a layer at a time until none are left.
  for (let i = 0, prev = ""; i < 4 && prev !== text; i++) { prev = text; text = text.replace(/(\*\*|__|\*|_)(\S(?:.*?\S)?)\1/g, "$2"); }
  return text ? text.slice(0, 1800) : null;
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

// Book sites we read pages from. Anything else is never fetched (only its address is looked at).
const SITES: [RegExp, string][] = [
  [/(^|\.)goodreads\.com$/, "Goodreads"],
  [/(^|\.)bookshop\.org$/, "Bookshop.org"],
  [/(^|\.)thestorygraph\.com$/, "StoryGraph"],
  [/(^|\.)amazon\.(com|ca|co\.uk|com\.au|de|fr|es|it|in|co\.jp|com\.mx|com\.br|nl|se|ie)$/, "Amazon"],
  [/(^|\.)barnesandnoble\.com$/, "Barnes & Noble"],
  [/(^|\.)libbyapp\.com$/, "Libby"],
  [/(^|\.)overdrive\.com$/, "OverDrive"],
  [/(^|\.)bibliocommons\.com$/, "your library"],
  [/(^|\.)worldcat\.org$/, "WorldCat"],
  [/(^|\.)openlibrary\.org$/, "Open Library"],
  [/(^|\.)books\.google\.[a-z.]+$/, "Google Books"],
];
export const siteName = (url: string) => {
  try { const h = new URL(url).hostname.replace(/^www\./, ""); return SITES.find(([re]) => re.test(h))?.[1] ?? null; }
  catch { return null; }
};

const isbnIn = (s: string) => {
  const d = decodeURIComponent(s);
  return d.match(/(?<!\d)(97[89]\d{10})(?!\d)/)?.[1]
    ?? d.match(/\/(?:dp|gp\/product|product)\/(\d{9}[\dX])(?![\dA-Z])/i)?.[1]
    ?? d.match(/isbn[=:/]\s*(\d{9}[\dX])(?![\dA-Z])/i)?.[1] ?? null;
};

async function readPage(url: URL): Promise<{ isbn: string | null; title: string | null }> {
  try {
    const res = await fetch(url, {
      headers: { ...UA, Accept: "text/html" }, redirect: "follow", signal: AbortSignal.timeout(5000), cache: "no-store",
    });
    if (!res.ok || !siteName(res.url)) return { isbn: null, title: null };
    const html = (await res.text()).slice(0, 600_000);
    const meta = (p: string) =>
      html.match(new RegExp(`<meta[^>]+(?:property|name)=["']${p}["'][^>]+content=["']([^"']+)["']`, "i"))?.[1]
      ?? html.match(new RegExp(`<meta[^>]+content=["']([^"']+)["'][^>]+(?:property|name)=["']${p}["']`, "i"))?.[1] ?? null;
    const decode = (s: string) => s.replace(/&amp;/g, "&").replace(/&#39;|&#x27;/g, "'").replace(/&quot;/g, '"');
    const isbn = meta("books:isbn") ?? (html.match(/"isbn(?:13)?"\s*:\s*"(\d{10,13})"/)?.[1] ?? null);
    const t = meta("og:title");
    return { isbn: isbn && /^\d{9}[\dX]$|^\d{13}$/.test(isbn) ? isbn : null, title: t ? decode(t) : null };
  } catch { return { isbn: null, title: null }; }
}

/** "Piranesi by Susanna Clarke | Goodreads" → { title, author } */
function splitTitle(raw: string): { title: string; author: string | null } {
  const t = raw.replace(/\s*[|–—]\s*(goodreads|the storygraph|bookshop.*|amazon.*|barnes.*)$/i, "").replace(/:\s*a novel$/i, "").trim();
  const by = t.match(/^(.*?)\s+by\s+(.+)$/i);
  return by ? { title: by[1].trim(), author: by[2].trim() } : { title: t, author: null };
}

/** The words in a book page's address, e.g. goodreads …/50202953-piranesi → "piranesi". */
function slugWords(url: URL): string | null {
  const p = url.pathname;
  const slug = p.match(/\/book\/show\/\d+[-.]([^/?#]+)/)?.[1]
    ?? p.match(/\/p\/books\/([^/?#]+)/)?.[1]
    ?? p.match(/^\/([^/]+)\/dp\//)?.[1]
    ?? p.match(/\/books?\/([a-z][^/?#]{3,})/i)?.[1];
  return slug ? decodeURIComponent(slug).replace(/[-_.+]+/g, " ").replace(/\b\d+\b/g, "").trim() || null : null;
}

async function byTitle(title: string, author: string | null, source: string | null): Promise<BookDetails | null> {
  const docs = await search(author ? { title, author } : { title });
  const want = norm(title);
  const hit = docs.find((d) => norm(d.title) === want && d.cover_i) ?? docs.find((d) => norm(d.title) === want)
    ?? docs.find((d) => norm(d.title).startsWith(want) && d.cover_i);
  return hit ? describe(hit, source) : null;
}

/**
 * Find a book from what a member pasted or typed: a link to a book page (Goodreads, Bookshop, StoryGraph,
 * Amazon, a library…) or a title. Links are read by ISBN where possible, then by the page's title, then by
 * the words in the address. Returns null for a link we can't make sense of; a typed title with no match
 * comes back as typed, with no cover.
 */
export async function findBook(input: string): Promise<BookDetails | null> {
  const text = input.trim();
  let url: URL | null = null;
  try { url = new URL(/^https?:\/\//i.test(text) ? text : /^[\w-]+(\.[\w-]+)+\/\S+$/.test(text) ? `https://${text}` : ""); } catch { url = null; }

  if (!url) {
    // "James by Percival Everett" is a title and author; "Death by Chocolate" is just a title.
    const { title, author } = splitTitle(text);
    return (await byTitle(title, author, null))
      ?? (author ? await byTitle(text, null, null) : null)
      ?? { title: text, author: null, cover: null, pages: null, genre: null, description: null, source: null };
  }

  const known = !!siteName(url.href);
  const source = known && url.protocol === "https:" ? url.href.slice(0, 500) : null;
  const isbn = isbnIn(url.href);
  if (isbn) {
    const [doc] = await search({ isbn });
    if (doc) return describe(doc, source);
  }
  if (known) {
    const page = await readPage(url);
    if (page.isbn) { const [doc] = await search({ isbn: page.isbn }); if (doc) return describe(doc, source); }
    if (page.title) { const { title, author } = splitTitle(page.title); const b = await byTitle(title, author, source); if (b) return b; }
  }
  const words = slugWords(url);
  if (words) {
    const docs = await search({ q: words });
    const w = new Set(norm(words).split(" "));
    const hit = docs.find((d) => norm(d.title).split(" ").every((x) => w.has(x)) && d.cover_i)
      ?? docs.find((d) => norm(d.title).split(" ").every((x) => w.has(x)));
    if (hit) return describe(hit, source);
  }
  return null;
}
