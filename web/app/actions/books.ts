"use server";

import { findBook, lookupBook } from "@/lib/books";
import { getServerSupabase } from "@/lib/supabase/server";

type Result = { error?: string };

/** "I'll pick it now": the meeting's book, with its cover and author from Open Library. */
export async function chooseMeetingBook(meetingId: string, title: string, author: string): Promise<Result> {
  const sb = await getServerSupabase();
  if (!sb) return { error: "not_configured" };
  if (!title.trim()) return { error: "title_required" };
  const b = await lookupBook(title, author);
  const { error } = await sb.rpc("set_meeting_book", { mid: meetingId, book_title: b.title, book_author: b.author, cover: b.cover });
  return error ? { error: error.message } : {};
}

/** "Add a book" on What we've read. month is "YYYY-MM" or empty. */
export async function addPastRead(clubId: string, title: string, month: string): Promise<Result> {
  const sb = await getServerSupabase();
  if (!sb) return { error: "not_configured" };
  if (!title.trim()) return { error: "title_required" };
  const b = await lookupBook(title);
  const { error } = await sb.rpc("add_past_read", {
    cid: clubId, book_title: b.title, book_author: b.author, cover: b.cover,
    read_month: /^\d{4}-\d{2}$/.test(month) ? `${month}-01` : null,
  });
  return error ? { error: error.message } : {};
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
