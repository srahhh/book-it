"use server";

import { findBook, lookupBook } from "@/lib/books";
import { getServerSupabase } from "@/lib/supabase/server";

type Result = { error?: string; title?: string };

/**
 * What a member typed or pasted, as a book: a Goodreads link, or a title (with "by Author" or an author
 * field) looked up on Apple Books, then Open Library. A typed title nothing matches is kept as typed,
 * so a little-known book can still go on the shelf; a link that can't be used is an error.
 */
async function resolve(input: string, author?: string | null) {
  const text = input.trim();
  const found = await findBook(author?.trim() ? `${text} by ${author.trim()}` : text);
  if (typeof found !== "string") return found;
  if (found !== "not_found") return found;
  return lookupBook(text, author);
}

/** "I'll pick it now": the meeting's book, from a Goodreads link or a title. */
export async function chooseMeetingBook(meetingId: string, title: string, author: string): Promise<Result> {
  const sb = await getServerSupabase();
  if (!sb) return { error: "not_configured" };
  if (!title.trim()) return { error: "title_required" };
  const b = await resolve(title, author);
  if (typeof b === "string") return { error: b };
  const { error } = await sb.rpc("set_meeting_book", { mid: meetingId, book_title: b.title, book_author: b.author, cover: b.cover });
  return error ? { error: error.message } : { title: b.title };
}

/** "Add a book" on What we've read, from a Goodreads link or a title. month is "YYYY-MM" or empty. */
export async function addPastRead(clubId: string, title: string, month: string, hostId: string | null = null): Promise<Result> {
  const sb = await getServerSupabase();
  if (!sb) return { error: "not_configured" };
  if (!title.trim()) return { error: "title_required" };
  const b = await resolve(title);
  if (typeof b === "string") return { error: b };
  const { error } = await sb.rpc("add_past_read", {
    cid: clubId, book_title: b.title, book_author: b.author, cover: b.cover,
    read_month: /^\d{4}-\d{2}$/.test(month) ? `${month}-01` : null,
    host_member: hostId,
  });
  return error ? { error: error.message } : { title: b.title };
}

/** Add another option: a pasted link or a title, with an optional note from the host. */
export async function addOption(meetingId: string, input: string, note: string): Promise<Result> {
  const sb = await getServerSupabase();
  if (!sb) return { error: "not_configured" };
  if (!input.trim()) return { error: "title_required" };
  const b = await findBook(input);
  if (typeof b === "string") return { error: b };
  const { error } = await sb.rpc("add_option", {
    mid: meetingId, book_title: b.title, book_author: b.author, cover: b.cover, book_pages: b.pages,
    book_genre: b.genre, book_description: b.description, source: b.source, option_note: note.trim() || null,
  });
  return error ? { error: error.message } : {};
}
