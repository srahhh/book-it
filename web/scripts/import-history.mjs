#!/usr/bin/env node
/**
 * One-time import of a club's history from the club's Google Sheet: past meetings, what was read,
 * every month's options and which one won. Run from web/:
 *
 *   node scripts/import-history.mjs --sheet <sheet id>            # dry run: prints the plan, changes nothing
 *   node scripts/import-history.mjs --sheet <sheet id> --apply    # writes it
 *
 * The sheet id is the long part of its link, between /d/ and /edit; the sheet must be shared as "Anyone with the link".
 * Options: --club "OG Book Club" (the default)   --csv <file.csv> (instead of fetching the sheet)
 * Needs NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SECRET_KEY in .env.local (never commit them).
 *
 * The sheet's columns: Month, Host (for discussion), Name, Title, Author, Action (Picked / Suggested), Goodreads Link.
 * A row's Month and Host carry down until the next filled-in row. Reading of a row in month M:
 *   - "Host" hosted the meeting in M, where the Picked book was discussed.
 *   - "Name" chose M's options; in Book It they belong to the meeting the month before (M-1), which
 *     Name hosted, and the Picked one is that meeting's confirmed winner.
 * Rows above the first Month are from before the club kept dates: their picks go on the shelf with no
 * date; their suggestions can't be placed, so they're listed and skipped.
 * People who aren't members yet are added by first name, with no device: when they open the club link
 * they tap "I'm already a member" and pick their name.
 * Safe to run twice: meetings are matched by month, books by title, options and shelf entries by book.
 */
import { readFileSync } from "node:fs";
import { createClient } from "@supabase/supabase-js";

const args = process.argv.slice(2);
const arg = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
const APPLY = args.includes("--apply");
const CLUB = arg("--club", "OG Book Club");
const SHEET = arg("--sheet", null);
const CSV = arg("--csv", null);

// ---------------------------------------------------------------- env
for (const line of (() => { try { return readFileSync(".env.local", "utf8").split("\n"); } catch { return []; } })()) {
  const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/);
  if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^["']|["']$/g, "");
}
const URL_ = process.env.NEXT_PUBLIC_SUPABASE_URL, KEY = process.env.SUPABASE_SECRET_KEY;
if (!URL_ || !KEY) { console.error("Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SECRET_KEY (run from web/, with .env.local)."); process.exit(1); }
const sb = createClient(URL_, KEY, { auth: { persistSession: false, autoRefreshToken: false } });

// ---------------------------------------------------------------- the sheet
function parseCsv(text) {
  const rows = []; let row = [], cell = "", q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) { if (c === '"' && text[i + 1] === '"') { cell += '"'; i++; } else if (c === '"') q = false; else cell += c; }
    else if (c === '"') q = true;
    else if (c === ",") { row.push(cell); cell = ""; }
    else if (c === "\n") { row.push(cell.replace(/\r$/, "")); rows.push(row); row = []; cell = ""; }
    else cell += c;
  }
  if (cell || row.length) { row.push(cell.replace(/\r$/, "")); rows.push(row); }
  return rows;
}
if (!CSV && !SHEET) { console.error("Pass --sheet <sheet id> (or --csv <file>)."); process.exit(1); }
const text = CSV ? readFileSync(CSV, "utf8")
  : await fetch(`https://docs.google.com/spreadsheets/d/${SHEET}/export?format=csv&gid=0`).then((r) => {
      if (!r.ok) throw new Error(`Couldn't read the sheet (${r.status}). Share it as "Anyone with the link", or pass --csv.`);
      return r.text();
    });
const [head, ...body] = parseCsv(text);
const col = (name) => head.findIndex((h) => h.trim().toLowerCase().startsWith(name));
const C = { month: col("month"), host: col("host"), name: col("name"), title: col("title"), author: col("author"), action: col("action") };
if (Object.values(C).some((i) => i < 0)) throw new Error(`Unexpected columns: ${head.join(", ")}`);

const MONTHS = ["january", "february", "march", "april", "may", "june", "july", "august", "september", "october", "november", "december"];
const ymOf = (s) => { const m = s.trim().toLowerCase().match(/^([a-z]+)\s+(\d{4})$/); const i = m ? MONTHS.indexOf(m[1]) : -1; return i < 0 ? null : { y: +m[2], m: i + 1 }; };
const key = ({ y, m }) => `${y}-${String(m).padStart(2, "0")}`;
const prev = ({ y, m }) => (m === 1 ? { y: y - 1, m: 12 } : { y, m: m - 1 });
const clean = (s) => (s ?? "").trim().replace(/\s+/g, " ");
// "The nightingale" → "The Nightingale": a title with a long word in lower case gets title case (short words stay small).
const SMALL = new Set(["a", "an", "the", "of", "and", "in", "to", "for", "on", "at", "by", "with", "but", "or", "is"]);
const titleCase = (t) => (/(^|\s)[a-z][a-z'’]{3,}/.test(t)
  ? t.split(" ").map((w, i) => (i > 0 && SMALL.has(w.toLowerCase()) ? w.toLowerCase() : w[0].toUpperCase() + w.slice(1))).join(" ")
  : t);
const AUTHOR_FIX = { "claire leslie hall": "Clare Leslie Hall" };

let ym = null, host = null;
const months = new Map(); // "2026-05" → { ym, host, picked, by, options: [{title, author, picked}] }
const undated = { picks: [], skipped: [] };
for (const r of body) {
  const title = clean(r[C.title]);
  if (!title) continue;
  if (clean(r[C.month])) { ym = ymOf(r[C.month]); if (!ym) throw new Error(`Can't read month "${r[C.month]}"`); host = clean(r[C.host]) || null; }
  const author = clean(r[C.author]) || null;
  const book = { title: titleCase(title), author: author ? AUTHOR_FIX[author.toLowerCase()] ?? author : null };
  const picked = clean(r[C.action]).toLowerCase() === "picked";
  const by = clean(r[C.name]) || null;
  if (!ym) { (picked ? undated.picks : undated.skipped).push({ ...book, by }); continue; }
  const k = key(ym);
  const mo = months.get(k) ?? { ym, host, by, picked: null, options: [] };
  mo.options.push({ ...book, picked });
  if (picked) mo.picked = book;
  months.set(k, mo);
}

// ---------------------------------------------------------------- the club
const { data: clubs } = await sb.from("clubs").select("id, name, timezone").ilike("name", CLUB);
if (clubs?.length !== 1) throw new Error(`Expected one club called "${CLUB}", found ${clubs?.length ?? 0}.`);
const club = clubs[0], tz = club.timezone || "America/Los_Angeles";

/** 6:00 pm on the third Friday of the month, in the club's time zone, as UTC. */
function meetingTime({ y, m }) {
  const firstDow = new Date(Date.UTC(y, m - 1, 1)).getUTCDay();
  const day = 1 + ((5 - firstDow + 7) % 7) + 14;
  const guess = Date.UTC(y, m - 1, day, 18);
  const parts = Object.fromEntries(new Intl.DateTimeFormat("en-US", { timeZone: tz, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" })
    .formatToParts(new Date(guess)).map((p) => [p.type, p.value]));
  const asLocal = Date.UTC(+parts.year, +parts.month - 1, +parts.day, +parts.hour, +parts.minute);
  return new Date(guess - (asLocal - guess)).toISOString();
}

const plan = [];
const say = (s) => plan.push(s);

// members, by first name
const { data: mems } = await sb.from("members").select("id, name").eq("club_id", club.id).is("left_at", null);
const memberIds = new Map((mems ?? []).map((m) => [m.name.trim().toLowerCase(), m.id]));
const people = new Set([...months.values()].flatMap((mo) => [mo.host, mo.by]).filter(Boolean));
async function member(name) {
  if (!name) return null;
  const k = name.toLowerCase();
  if (memberIds.has(k)) return memberIds.get(k);
  say(`Add member ${name} (no device yet: they pick their name with "I'm already a member")`);
  if (!APPLY) { memberIds.set(k, `new:${name}`); return memberIds.get(k); }
  const { data, error } = await sb.from("members").insert({ club_id: club.id, name }).select("id").single();
  if (error) throw error;
  memberIds.set(k, data.id);
  return data.id;
}
for (const p of people) await member(p);

// books, by title (and author where both have one); new ones get an Open Library cover when one matches
const norm = (s) => s.toLowerCase().replace(/^(the|a|an)\s+/, "").replace(/[^\p{L}\p{N}]+/gu, " ").trim();
const bookIds = new Map();
async function cover(title, author) {
  try {
    const q = new URLSearchParams({ title, ...(author ? { author } : {}), fields: "title,author_name,cover_i", limit: "8" });
    const res = await fetch(`https://openlibrary.org/search.json?${q}`, { headers: { "User-Agent": "BookIt/1.0 (book club app; history import)" }, signal: AbortSignal.timeout(6000) });
    const docs = res.ok ? (await res.json()).docs ?? [] : [];
    const hit = docs.find((d) => norm(d.title) === norm(title) && d.cover_i);
    return { cover: hit ? `https://covers.openlibrary.org/b/id/${hit.cover_i}-M.jpg` : null, author: author ?? hit?.author_name?.[0] ?? null };
  } catch { return { cover: null, author }; }
}
async function book({ title, author }) {
  const k = norm(title);
  if (bookIds.has(k)) return bookIds.get(k);
  const { data: found } = await sb.from("books").select("id, title, author").ilike("title", title.replace(/[%_]/g, "\\$&"));
  const same = (found ?? []).find((b) => !author || !b.author || norm(b.author) === norm(author));
  if (same) { bookIds.set(k, same.id); return same.id; }
  const c = await cover(title, author);
  say(`Add book ${title}${c.author ? ` by ${c.author}` : ""}${c.cover ? "" : " (no cover found)"}`);
  if (!APPLY) { bookIds.set(k, `new:${title}`); return bookIds.get(k); }
  const { data, error } = await sb.from("books").insert({ title, author: c.author, cover_url: c.cover }).select("id").single();
  if (error) throw error;
  bookIds.set(k, data.id);
  return data.id;
}

// meetings, by month
const { data: meets } = await sb.from("meetings").select("id, starts_at, status, host_member_id, reading_book_id").eq("club_id", club.id).neq("status", "cancelled");
const monthOf = (iso) => new Intl.DateTimeFormat("en-CA", { timeZone: tz, year: "numeric", month: "2-digit" }).format(new Date(iso)).slice(0, 7);
const meetingIn = new Map((meets ?? []).map((m) => [monthOf(m.starts_at), m]));
async function meeting(ymv, hostName, readingId) {
  const k = key(ymv);
  const hostId = await member(hostName);
  const have = meetingIn.get(k);
  if (have) {
    const patch = {};
    if (hostId && !have.host_member_id) patch.host_member_id = hostId;
    if (readingId && have.reading_book_id !== readingId) patch.reading_book_id = readingId;
    if (Object.keys(patch).length) {
      say(`Update the ${have.status} ${k} meeting: ${Object.keys(patch).join(", ").replace(/_member_id|_book_id/g, "")}`);
      if (APPLY) { const { error } = await sb.from("meetings").update(patch).eq("id", have.id); if (error) throw error; }
    }
    return have.id;
  }
  say(`Add the ${k} meeting${hostName ? `, hosted by ${hostName}` : ""}`);
  if (!APPLY) { const m = { id: `new:${k}`, status: "done", host_member_id: hostId }; meetingIn.set(k, m); return m.id; }
  const { data, error } = await sb.from("meetings").insert({ club_id: club.id, starts_at: meetingTime(ymv), host_member_id: hostId, reading_book_id: readingId, status: "done" }).select("id, status").single();
  if (error) throw error;
  meetingIn.set(k, data);
  return data.id;
}

for (const mo of [...months.values()].sort((a, b) => key(a.ym).localeCompare(key(b.ym)))) {
  const pickedId = mo.picked ? await book(mo.picked) : null;
  // The meeting this month's book was discussed at, and the shelf.
  // A month that hasn't happened yet gets no made-up "done" meeting and no shelf entry:
  // its book goes on the booked meeting (if there is one), and the vote below still imports.
  const future = !meetingIn.get(key(mo.ym)) && new Date(meetingTime(mo.ym)) > new Date();
  if (future) say(`${key(mo.ym)} hasn't happened yet: no meeting or shelf entry for it`);
  const discussedAt = future ? null : await meeting(mo.ym, mo.host, pickedId);
  const isDone = meetingIn.get(key(mo.ym))?.status === "done";
  if (pickedId && isDone) {
    say(`Shelf: ${mo.picked.title}, read ${key(mo.ym)}`);
    if (APPLY) {
      const { error } = await sb.from("past_reads").upsert({ club_id: club.id, book_id: pickedId, meeting_id: discussedAt, hosted_by: await member(mo.host), read_on: `${key(mo.ym)}-01` }, { onConflict: "club_id,book_id", ignoreDuplicates: true });
      if (error) throw error;
    }
  }
  // The vote that picked it: the month before, at the meeting hosted by whoever chose the options.
  const votedAt = await meeting(prev(mo.ym), mo.by, null);
  const by = await member(mo.by);
  say(`Options for ${key(mo.ym)} from ${mo.by}: ${mo.options.map((o) => o.title + (o.picked ? " (won)" : "")).join(", ")}`);
  let pos = 0;
  for (const o of mo.options) {
    const bid = await book(o);
    if (APPLY) {
      const { error } = await sb.from("options").upsert({ meeting_id: votedAt, book_id: bid, added_by: by, position: pos++ }, { onConflict: "meeting_id,book_id", ignoreDuplicates: true });
      if (error) throw error;
    }
  }
  if (pickedId && APPLY) {
    const confirmed = new Date(new Date(meetingTime(prev(mo.ym))).getTime() + 2 * 3600e3).toISOString();
    const { error } = await sb.from("counts").upsert({ meeting_id: votedAt, winner_book_id: pickedId, confirmed_at: confirmed }, { onConflict: "meeting_id", ignoreDuplicates: true });
    if (error) throw error;
  }
}

for (const p of undated.picks) {
  const bid = await book(p);
  say(`Shelf (no date): ${p.title}`);
  if (APPLY) {
    const { error } = await sb.from("past_reads").upsert({ club_id: club.id, book_id: bid, read_on: null, added_by_hand: false }, { onConflict: "club_id,book_id", ignoreDuplicates: true });
    if (error) throw error;
  }
}

console.log(`${APPLY ? "Imported into" : "Dry run for"} ${club.name} (${tz})\n`);
for (const line of plan) console.log("  " + line);
if (undated.skipped.length) console.log(`\nSkipped (suggested with no month, so there's no vote to put them in): ${undated.skipped.map((s) => s.title).join(", ")}`);
if (!APPLY) console.log("\nNothing changed. Run again with --apply to write it.");
