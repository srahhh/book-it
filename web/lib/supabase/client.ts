import { createBrowserClient } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";
import { SUPABASE_KEY, SUPABASE_URL, supabaseConfigured } from "./env";

let client: SupabaseClient | null = null;

/*
 * Staying signed in. This device's identity is an anonymous Supabase session kept in cookies. Phones lose
 * those now and then (iPhones cap cookies written by a page at 7 days; a refresh that races another can
 * end the session). Losing it used to mean a brand-new, empty device. So we keep two spares in this
 * device's own storage, which home-screen apps keep:
 *  1. a copy of the session, restored when the cookies are gone;
 *  2. the clubs this device is in (invite token + which member it is), rejoined quietly if the session
 *     itself can't come back. That's what "I'm already a member" does, without the hunt for the link.
 */
const SESSION_KEY = "bk-session";
const CLUBS_KEY = "bk-clubs";
type Spare = { access_token: string; refresh_token: string };
type ClubSpare = { clubId: string; token: string; memberId: string };

const read = <T,>(k: string): T | null => { try { return JSON.parse(localStorage.getItem(k) ?? "null") as T | null; } catch { return null; } };
const write = (k: string, v: unknown) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* private mode */ } };

/** The browser's Supabase client (one per tab). Returns null until the env keys are set. */
export function getSupabase(): SupabaseClient | null {
  if (!supabaseConfigured) return null;
  if (!client) {
    client = createBrowserClient(SUPABASE_URL, SUPABASE_KEY);
    client.auth.onAuthStateChange((_e, session) => {
      if (session) write(SESSION_KEY, { access_token: session.access_token, refresh_token: session.refresh_token });
    });
  }
  return client;
}

/** Club pages call this, so the device can find its way back into its clubs. */
export function rememberClub(spare: ClubSpare) {
  const all = (read<ClubSpare[]>(CLUBS_KEY) ?? []).filter((c) => c.clubId !== spare.clubId);
  write(CLUBS_KEY, [spare, ...all].slice(0, 3));
}

let pending: Promise<SupabaseClient> | null = null;
/** True when this page load brought a lost sign-in back (the page should reload to show it). */
export let recovered = false;

/**
 * The client, with this device signed in (anonymously on its first visit).
 * Safe to call from several places at once: they share one sign-in.
 */
export function ensureDevice(): Promise<SupabaseClient> {
  const sb = getSupabase();
  if (!sb) return Promise.reject(new Error("Supabase isn't connected yet."));
  pending ??= (async () => {
    const { data } = await sb.auth.getSession();
    if (data.session) return sb;
    // 1. The cookies are gone: put the saved session back.
    const spare = read<Spare>(SESSION_KEY);
    if (spare?.refresh_token) {
      const { data: back } = await sb.auth.setSession(spare);
      if (back.session) { recovered = true; return sb; }
    }
    // 2. A new device identity, then quietly rejoin the clubs this device was in.
    const { error } = await sb.auth.signInAnonymously();
    if (error) throw error;
    for (const c of read<ClubSpare[]>(CLUBS_KEY) ?? []) {
      const { error: e } = await sb.rpc("claim_member", { token: c.token, member: c.memberId });
      if (!e) recovered = true;
    }
    return sb;
  })().catch((e) => { pending = null; throw e; });
  return pending;
}

/** Turns a Postgres error from our functions into words for people. */
export function friendlyError(e: unknown): string {
  const msg = e && typeof e === "object" && "message" in e ? String((e as { message: unknown }).message) : String(e);
  if (msg.includes("too_many_clubs")) return "You're in 3 clubs (the maximum allowed).";
  if (msg.includes("club_full")) return "This club is full. A club can have up to 20 members.";
  if (msg.includes("not_a_member")) return "This device isn't in that club.";
  if (msg.includes("unreadable_link")) return "We couldn't read that Goodreads link. Type the book's title instead.";
  if (msg.includes("no_ballots")) return "Nobody has ranked yet. Once someone seals a ballot, you can count.";
  if (msg.includes("count_confirmed")) return "The count is official, so the shortlist is settled.";
  if (msg.includes("count_not_finished")) return "Step through every round before making it official.";
  if (msg.includes("not_counted")) return "Count the votes first.";
  if (msg.includes("unsupported_link")) return "For now, only Goodreads links work. Paste one of those, or type the title.";
  if (msg.includes("not_found")) return "We couldn't find that book. Check the spelling, add the author (\u201cKin by Tayari Jones\u201d), or paste its Goodreads link.";
  if (msg.includes("already_on_shortlist")) return "That book is already on the shortlist.";
  if (msg.includes("shortlist_full")) return "That's 10 options, which is the limit. Remove one to add another.";
  if (msg.includes("need_two_options")) return "Ranking opens once there are at least two options.";
  if (msg.includes("rank_every_option")) return "The shortlist changed while you were ranking. Have another look.";
  if (msg.includes("meeting_over")) return "That meeting is over. Book the next one first.";
  if (msg.includes("note_too_long")) return "Keep the note under 500 characters.";
  if (msg.includes("already_on_shelf")) return "That book is already on the shelf.";
  if (msg.includes("bad_link")) return "This invite link doesn't work anymore. Ask whoever invited you to send it again.";
  if (msg.includes("already_member")) return "This device is already in that club.";
  if (msg.includes("name_required")) return "Add your first name.";
  if (msg.includes("club_name_required")) return "Give the club a name.";
  if (msg.includes("date_required")) return "Pick a date.";
  if (msg.includes("title_required")) return "Add the book's title.";
  if (msg.includes("not_last_member")) return "Someone else is in the club now, so it won’t be deleted. You can still leave.";
  if (msg.includes("last_member")) return "You’re the only one left, so leaving now deletes the club. Read the new warning first.";
  if (msg.includes("members_changed")) return "Someone joined or left while you were moving people. Have another look.";
  if (msg.includes("meeting_changed")) return "The next meeting changed while you were moving people. Refresh and have another look.";
  if (msg.includes("clubs_changed")) return "Your clubs changed. Reload and try again.";
  if (msg.includes("book_not_in_club")) return "Notes are for books the club is reading or has read.";
  if (msg.includes("not_in_club")) return "They're not in the club anymore.";
  if (/fetch|network/i.test(msg)) return "Couldn't reach Book It. Check your connection and try again.";
  return "Something went wrong. Try again.";
}
