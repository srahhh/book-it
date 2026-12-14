import "server-only";

export type FoundBook = { title: string; author: string | null; cover: string | null };

const norm = (s: string) => s.toLowerCase().replace(/^(the|a|an)\s+/, "").replace(/[^\p{L}\p{N}]+/gu, " ").trim();

/**
 * Look a title up on Open Library for its author and cover. Keeps the title as the member typed it,
 * and only trusts a result whose title matches, so a typo never brings back the wrong book's cover.
 * Never throws: with no match (or Open Library down) the book is saved as typed.
 */
export async function lookupBook(title: string, author?: string | null): Promise<FoundBook> {
  const typed = { title: title.trim(), author: author?.trim() || null, cover: null };
  if (!typed.title) return typed;
  const q = new URLSearchParams({ title: typed.title, limit: "5", fields: "title,author_name,cover_i" });
  if (typed.author) q.set("author", typed.author);
  try {
    const res = await fetch(`https://openlibrary.org/search.json?${q}`, {
      headers: { "User-Agent": "BookIt/1.0 (book club app)" },
      signal: AbortSignal.timeout(3500),
      next: { revalidate: 60 * 60 * 24 },
    });
    if (!res.ok) return typed;
    const { docs } = (await res.json()) as { docs?: { title: string; author_name?: string[]; cover_i?: number }[] };
    const want = norm(typed.title);
    const hit = docs?.find((d) => norm(d.title) === want && d.cover_i) ?? docs?.find((d) => norm(d.title) === want);
    if (!hit) return typed;
    return {
      title: typed.title,
      author: typed.author ?? hit.author_name?.[0] ?? null,
      cover: hit.cover_i ? `https://covers.openlibrary.org/b/id/${hit.cover_i}-M.jpg` : null,
    };
  } catch {
    return typed;
  }
}
