/** Genre labels from Open Library subjects, Apple Books or Goodreads genres, and the tag colour for each (tokens --genre-*). */
const RULES: [RegExp, string, string][] = [
  [/\b(myster(y|ies)|detective|crime|cozy)\b/, "Mystery", "mystery"],
  [/\b(thrillers?|suspense)\b/, "Thriller", "thriller"],
  [/\b(horror|ghost stories)\b/, "Horror", "horror"],
  [/\b(science fiction|fantasy|dystopia)/, "Sci-fi and fantasy", "scifi"],
  [/\b(romance|romantic|love stories)\b/, "Romance", "romance"],
  [/\bhistorical fiction\b/, "Historical fiction", "historical"],
  [/\b(humor|humorous|satire)\b/, "Humor", "humor"],
  [/\b(biograph(y|ies)|memoirs?|autobiography)\b/, "Memoir", "biography"],
  [/\bfiction\b/, "Literary fiction", "literary"],
];

export function genreFromSubjects(subjects: string[] | undefined): string | null {
  const s = (subjects ?? []).slice(0, 40).join(" | ").toLowerCase();
  if (!s) return null;
  return RULES.find(([re]) => re.test(s))?.[1] ?? "Nonfiction";
}

/** The colour token for a genre label: "Mystery" → "mystery", anything unknown → "other". */
export function genreKey(label: string | null | undefined): string {
  return RULES.find(([, l]) => l === label)?.[2] ?? "other";
}
