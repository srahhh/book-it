# Book It: build brief

For Claude Code (or anyone) building the production app. Written Dec 14, 2026.

**The spec is the prototype.** Live: https://srahhh.github.io/book-it/ (source: `index.html` in this repo). Use the bar of numbered links along the top to jump between states. Where this brief and the prototype disagree, the prototype wins on look and copy, and this brief wins on rules and data.

**Design source:** Figma file `C8Fu43SUyXOh4f54yKMZMM` ("Book Club App"). Phone screens are the primary reference; tablet and desktop frames exist for the main screens. Variables, text styles and components (Button, Text link, Chip, Avatar, Tag, Book cover, Riso background) live on the Design System page.

---

## 1. What we're building

A web app for one book club (or up to three per person) that lives alongside the group text. Members join from a link with only a first name, see the next meeting, RSVP, rank the next book, claim what they're bringing, and keep notes on what they read. No accounts, no roles, no email.

Format: responsive web app that can be added to the home screen (PWA). Phone first, then tablet (600px+) and desktop (960px+, with a left sidebar).

## 2. Stack

- **Next.js (App Router) + TypeScript**, deployed on **Vercel** (push to `main` deploys; preview deploys per branch).
- **Supabase**: Postgres, **anonymous sign-in** (one anonymous user per device), Row Level Security, **Realtime** for the live count and RSVP/bring updates.
- **Book data:** Open Library first, Google Books as fallback, for cover, author, page count, subjects and a short description. Fetch on the server and store the result; don't call these from the browser on every view.
- Plain CSS with custom properties (port the tokens below); no UI framework needed. Fonts from Google Fonts: **League Spartan** 400/500/600/700 and **Literata** 300/400.
- Keys go in `.env.local` (never committed) and in Vercel's environment settings.

## 3. Identity and access

- On first visit, create a Supabase **anonymous user**. That user is "this device".
- A **member** is a person in a club: first name + avatar, linked to one or more anonymous users (devices).
- **Joining:** `/join/[token]` shows the invite (club name, description, next meeting), asks "What should we call you?" and an optional picture, then creates the member and the membership.
- **"I'm already a member":** on a new device, pick your name from the club's member list to attach this device to that member. (Open by design; the Recent changes log makes it visible.)
- **Club link:** one active token per club. "Reset link" makes a new token; the old one stops working for new joiners; current members are unaffected.
- **No roles.** Anyone in the club can do anything (edit club, remove a member, add options, run the count). "Host only" labels are guidance, not permissions. Every significant change is written to the club's **Recent changes** log with the actor's name.
- **RLS rule of thumb:** a row is readable/writable if the current anonymous user is linked to a member of that row's club.

## 4. Data model (starting point)

```
clubs           id, name, description, link_token, created_at
members         id, club_id, name, avatar_key, hosting_position, joined_at, left_at
member_devices  member_id, auth_user_id            -- many devices per member
people          id                                 -- one person across clubs
person_devices  person_id, auth_user_id
person_settings person_id, dietary[] , remind[]    -- shared across all their clubs
memberships     person_id, member_id, sort_order   -- primary/secondary/tertiary (max 3)
meetings        id, club_id, starts_at, place, host_member_id, reading_book_id, status
rsvps           meeting_id, member_id, answer      -- in | maybe | out
books           id, title, author, pages, genre, description, cover_url, source_url
options         id, meeting_id, book_id, added_by, note, position   -- max 10 per meeting
ballots         meeting_id, member_id, ranking book_id[] , sealed_at
counts          meeting_id, rounds jsonb, winner_book_id, confirmed_at
claims          meeting_id, member_id, text            -- bring list
past_reads      id, club_id, book_id, meeting_id null, hosted_by, read_on null, added_by_hand
notes           id, club_id, book_id, member_id, kind (insight|quote), page null, text, created_at
note_reactions  note_id, member_id, sticker_key        -- toggle on/off
favorites       member_id, book_id                     -- per club
activity        id, club_id, actor_member_id, text, created_at   -- "Recent changes"
```

Adjust freely; the important parts are: members are per club, a person can hold up to 3 memberships with their own order, and dietary/reminder settings belong to the person (shared across clubs) while favorites belong to the membership.

## 5. Rules

**Clubs and members**
- Max **20 members** per club. Max **3 clubs** per person. A 4th invite shows the "You're in 3 clubs" screen.
- **The last person in a club can leave, which deletes the club** and all its data, after a warning. Members added by name who haven't joined yet count as people in the club.
- Leaving a club removes you from the member list and hosting order; your notes and stickers stay, shown with your first name. Leaving moves your next club up (secondary becomes primary). With one club left, the club switcher disappears.
- Removing someone asks for confirmation, is logged, and suggests resetting the link.

**Meetings and hosting**
- One upcoming meeting per club at a time.
- Hosting order is a list; the next host is the member after the last meeting's host. Anyone can reorder, even while someone is down to host: whoever ends up first hosts the booked meeting.
- **Default for a new meeting:** third Friday of next month, 6:00 pm, next person in the hosting order. All editable.
- **Booking** a new meeting: advances the hosting order, resets RSVPs, moves the book just discussed into What we've read, and starts a fresh shortlist and bring list.
- **Once a meeting starts**, if nothing is booked, Home shows "Set the next one before everyone leaves". An hour in, if the next date isn't booked or the next book isn't official, people there get one notification.
- **Reset official pick:** from the It's official screen, anyone can undo the pick while that meeting is still upcoming. It goes back to before the count with every ballot kept; people can re-rank, options can be added or removed, and the count runs again.
- After the date passes with nothing booked, Home shows the "Nothing on the calendar" form. With no meeting booked, there's no shortlist or bring list.
- First meeting only: the onboarding form asks for date and time only (the person who started the club hosts).

**Shortlist and voting**
- Up to **10 options**. Add by pasted link (Goodreads, Bookshop, StoryGraph, Amazon, library) or by title; title search is the fallback when a link can't be read. Optional note from the host.
- Ranking opens at **2+ options**. Every member ranks every option (drag or arrows). Ballots are **sealed**: nobody sees anyone else's ranking, ever.
- If an option is added after someone ranked, it goes to the bottom of their ballot (prototype behaviour). Nudging them to re-rank is a nice-to-have.
- **The count (instant runoff):** each ballot counts for its highest-ranked book still in. A book with **more than half** wins. Otherwise the book with the fewest votes is out and its ballots move to their next choice. Repeat.
- **Tie for last:** look back through earlier rounds, most recent first; the tied book with fewer votes in a round where they differed is out. If they were tied in every earlier round (or it's round 1), **draw one at random**, seeded from the ballots so a recount gives the same result. Show a "Tie-break:" note on that round and repeat it on the winner screen. (See `count()` and `tieNote()` in the prototype.)
- The host opens the count from the shortlist ("Are all votes in?" → Open the count), steps through rounds together on one screen, and confirms with **Make it official**. Count screens should update live for everyone watching (Supabase Realtime).

**Bring list**
- One claim per member per meeting; quick picks or typed. The host sees dietary needs as **counts with no names** ("Two vegetarians and one gluten-free eater are coming. One person isn't drinking.").

**Notes**
- One notes page per book, opening on the book being read. Older/Newer step through the club's books; past picks from Ranked history open on their own with a "Back to ranked history" link.
- Kinds: Insight or Quote (optional page). Emoji allowed in text.
- 12 stickers, toggled per member: heart, sparkle, hundred, fire, point, cry, laugh, meh, quote, wine, book, star (line icons; SVG paths are in `STICON` in the prototype).
- You can delete your own notes (confirm first). No editing others'.

**What we've read and history**
- Books land on the shelf automatically after their meeting; can also be added by hand; removable in Edit (removing takes its notes with it, so confirm).
- Shelf: Most recent or A to Z, 9 per page, Previous/Next. Profile favorites: 6 per page, Previous/Next.
- Ranked history: every month's options, who suggested them, which won, hosted by whom. Picked books have "Our notes". Year switcher uses Older/Newer.

## 6. Screens, in build order

Each milestone should end deployed on Vercel and usable on a phone.

1. **Foundations.** Next.js app, tokens and fonts, app bar, tab bar (phone) / sidebar (desktop), Button / Text link / Chip / Avatar / Card components with their hover states. Supabase project, anonymous sign-in, RLS.
2. **Start a club** (name, description, your name and picture) → **Home – getting started** (checklist, book the first meeting, hosting order with "Invite some folks!").
3. **Invite / join** via link, "I'm already a member", club limit screen, Pick your picture (87 avatars; filters All / People / Animals and treats).
4. **Home** with a booked meeting: next meeting card (RSVP, Add to calendar `.ics`, Copy details, Add notes), book options card, bring card, hosting order, What we've read shelf. Plus the "meeting under way" and "no date set" states.
5. **Shortlist** (book cards, add option with link lookup, remove, host module with Open the count) and **Rank** (drag + arrows, sealed ballot screen).
6. **The count**: ready → rounds → winner, live via Realtime, tie-break notes, Make it official.
7. **Bring list.**
8. **Notes** (composer, stickers, delete own, emoji picker).
9. **Profile** (name, picture, favorites, dietary, reminders, your clubs with order), **Club** (name, description, link copy/reset, members, change order, leave, recent changes), **Ranked history**.
10. **Several clubs**: club switcher (phone tabs run to the screen edge), needs-you dots, join or start another.
11. **PWA and reminders**: manifest, icons, add-to-home-screen hint, push notifications for installed members who allow them (best effort; the calendar file is the fallback).

## 7. Design tokens (from the prototype and Figma)

- **Type:** League Spartan for UI (buttons 14/600, chips and links 12/500, labels 14/500, tabs 13/700, small labels 12/400). Literata Light 300 for headings and body (H1 34, H2 28, body 14, small 13).
- **Colours:** ink `#2F2F2F`, graphite `#5C5C62`, muted `#868686`, page `#F5F3F0`, card `#FCFCFC` with a 2px white edge, placeholder grey `rgba(223,223,223,.6)`, primary pink `#F5A2CC`, yellow `#FFD92E`, butter `#FEECA5` (your tile), oat `#F6F2E6`, host outline periwinkle `#6C8BE8` (3px), shelf band warm riso tile (`assets/riso-warm.webp`).
- **Hover:** Primary → `#D81071` with a cream label; Secondary → mist `#E6EAF3`; Highlight → lemon `#FFDD00`. The fill rises from the bottom as a hard-edged block while the label rolls up (380ms ease-out). Text links turn ink and the underline redraws left to right. Avatars get a light grey ring. All motion off under `prefers-reduced-motion`.
- **Genre tags:** coloured, white text, tilted -4° on book cards. Colours are Figma variables `color/genre/*`.
- **Pagers:** Older/Newer for timelines (Notes, Ranked history); Previous/Next for grids (shelf, favorites). Chevron before the back word, after the forward word, label centred.
- **Assets to carry over:** `assets/avatars/*.webp` (87), `assets/covers/*.webp`, `assets/illo/*.webp` (wide 2x art; `invite.webp` and `hero.webp` are the phone crops), `assets/riso-warm.webp`, logo.

## 8. Accessibility and quality bar

- Text and controls meet WCAG AA contrast; every control reachable and usable by keyboard with a visible focus state; screen-reader labels on icon buttons and stickers; live regions for "Saved" and count updates.
- Edits save as you go with an inline "Saved" tick; no Save buttons on Profile or Club.
- Works on a 390px phone through 1440px desktop. Test on a real iPhone (home-screen install changes storage and notifications).

## 9. Out of scope for v1

Accounts, email or phone sign-in, texts sent by the app, roles and permissions, ratings, reading progress, discussion questions, in-app chat, "similar books" suggestions, meeting themes.

## 10. Open decisions

1. Hand-built versus AI-assisted: which parts Sarah writes herself for the portfolio.
2. Next.js vs SvelteKit (this brief assumes Next.js).
3. Whether the default meeting day/time becomes a club setting.
4. Re-rank nudge and locking the shortlist once the count starts.
5. Privacy note wording (data held: first names, dietary needs, notes, meeting places, notification tokens).
