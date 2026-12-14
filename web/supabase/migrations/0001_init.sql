-- Book It: first schema, from BUILD_BRIEF.md section 4.
-- Run in Supabase → SQL Editor (or `supabase db push`).
--
-- Identity: every device is a Supabase anonymous user (auth.uid()).
--   member  = a person inside one club (first name + picture), linked to devices through member_devices.
--   person  = the same human across clubs (up to 3), linked to devices through person_devices.
--
-- Access rule of thumb (brief, section 3): a row is readable/writable when the current device
-- is linked to a current member of that row's club. There are no roles.
--
-- Creating a club, joining by link, "I'm already a member" and reading an invite before you are a member
-- go through security-definer functions added in milestones 2 and 3, so there are deliberately
-- no direct insert policies on clubs, members, member_devices, people or person_devices here.

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------- tables

create table public.clubs (
  id          uuid primary key default gen_random_uuid(),
  name        text not null check (length(trim(name)) between 1 and 80),
  description text not null default '' check (length(description) <= 500),
  link_token  text not null unique default encode(gen_random_bytes(12), 'hex'),
  created_at  timestamptz not null default now()
);

create table public.members (
  id               uuid primary key default gen_random_uuid(),
  club_id          uuid not null references public.clubs on delete cascade,
  name             text not null check (length(trim(name)) between 1 and 40),
  avatar_key       text,
  hosting_position int,
  joined_at        timestamptz not null default now(),
  left_at          timestamptz            -- set when someone leaves or is removed; their notes keep their first name
);
create index on public.members (club_id) where left_at is null;

create table public.member_devices (
  member_id    uuid not null references public.members on delete cascade,
  auth_user_id uuid not null references auth.users on delete cascade,
  primary key (member_id, auth_user_id)
);
create index on public.member_devices (auth_user_id);

create table public.people (
  id         uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now()
);

create table public.person_devices (
  person_id    uuid not null references public.people on delete cascade,
  auth_user_id uuid not null references auth.users on delete cascade,
  primary key (person_id, auth_user_id)
);
create index on public.person_devices (auth_user_id);

create table public.person_settings (            -- shared across all of a person's clubs
  person_id uuid primary key references public.people on delete cascade,
  dietary   text[] not null default '{}',
  remind    text[] not null default '{}'
);

create table public.memberships (                -- primary / secondary / tertiary
  person_id  uuid not null references public.people on delete cascade,
  member_id  uuid not null unique references public.members on delete cascade,
  sort_order smallint not null check (sort_order between 1 and 3),
  primary key (person_id, member_id)
);

create table public.books (                       -- filled on the server from Open Library / Google Books
  id          uuid primary key default gen_random_uuid(),
  title       text not null,
  author      text,
  pages       int,
  genre       text,
  description text,
  cover_url   text,
  source_url  text,
  created_at  timestamptz not null default now()
);

create table public.meetings (
  id              uuid primary key default gen_random_uuid(),
  club_id         uuid not null references public.clubs on delete cascade,
  starts_at       timestamptz not null,
  place           text not null default '',
  host_member_id  uuid references public.members on delete set null,
  reading_book_id uuid references public.books on delete set null,
  status          text not null default 'upcoming' check (status in ('upcoming', 'done', 'cancelled')),
  created_at      timestamptz not null default now()
);
create unique index one_upcoming_meeting_per_club on public.meetings (club_id) where status = 'upcoming';

create table public.rsvps (
  meeting_id uuid not null references public.meetings on delete cascade,
  member_id  uuid not null references public.members on delete cascade,
  answer     text not null check (answer in ('in', 'maybe', 'out')),
  updated_at timestamptz not null default now(),
  primary key (meeting_id, member_id)
);

create table public.options (                     -- the shortlist, max 10 per meeting
  id         uuid primary key default gen_random_uuid(),
  meeting_id uuid not null references public.meetings on delete cascade,
  book_id    uuid not null references public.books,
  added_by   uuid references public.members on delete set null,
  note       text check (length(note) <= 500),
  position   int not null default 0,
  created_at timestamptz not null default now(),
  unique (meeting_id, book_id)
);

create table public.ballots (                     -- sealed: only the member who cast it can ever read it
  meeting_id uuid not null references public.meetings on delete cascade,
  member_id  uuid not null references public.members on delete cascade,
  ranking    uuid[] not null,
  sealed_at  timestamptz not null default now(),
  primary key (meeting_id, member_id)
);

create table public.counts (
  meeting_id     uuid primary key references public.meetings on delete cascade,
  rounds         jsonb not null default '[]',
  winner_book_id uuid references public.books,
  confirmed_at   timestamptz
);

create table public.claims (                      -- the bring list: one claim per member per meeting
  meeting_id uuid not null references public.meetings on delete cascade,
  member_id  uuid not null references public.members on delete cascade,
  text       text not null check (length(trim(text)) between 1 and 120),
  updated_at timestamptz not null default now(),
  primary key (meeting_id, member_id)
);

create table public.past_reads (
  id            uuid primary key default gen_random_uuid(),
  club_id       uuid not null references public.clubs on delete cascade,
  book_id       uuid not null references public.books,
  meeting_id    uuid references public.meetings on delete set null,
  hosted_by     uuid references public.members on delete set null,
  read_on       date,
  added_by_hand boolean not null default false,
  created_at    timestamptz not null default now(),
  unique (club_id, book_id)
);

create table public.notes (
  id         uuid primary key default gen_random_uuid(),
  club_id    uuid not null references public.clubs on delete cascade,
  book_id    uuid not null references public.books,
  member_id  uuid not null references public.members on delete cascade,
  kind       text not null check (kind in ('insight', 'quote')),
  page       int check (page > 0),
  text       text not null check (length(trim(text)) between 1 and 2000),
  created_at timestamptz not null default now()
);
create index on public.notes (club_id, book_id, created_at);

create table public.note_reactions (
  note_id     uuid not null references public.notes on delete cascade,
  member_id   uuid not null references public.members on delete cascade,
  sticker_key text not null check (sticker_key in
    ('heart','sparkle','hundred','fire','point','cry','laugh','meh','quote','wine','book','star')),
  primary key (note_id, member_id, sticker_key)
);

create table public.favorites (                   -- private, per membership
  member_id uuid not null references public.members on delete cascade,
  book_id   uuid not null references public.books,
  primary key (member_id, book_id)
);

create table public.activity (                    -- "Recent changes"
  id              uuid primary key default gen_random_uuid(),
  club_id         uuid not null references public.clubs on delete cascade,
  actor_member_id uuid references public.members on delete set null,
  text            text not null,
  created_at      timestamptz not null default now()
);
create index on public.activity (club_id, created_at desc);

-- Removing a past read takes its notes with it (brief: "removing takes its notes with it, so confirm").
create function public.past_read_removed() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  delete from public.notes where club_id = old.club_id and book_id = old.book_id;
  return old;
end $$;
create trigger past_read_removed after delete on public.past_reads
  for each row execute function public.past_read_removed();

-- ---------------------------------------------------------------- limits from the brief

create function public.enforce_limits() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_table_name = 'members' then
    if (select count(*) from public.members where club_id = new.club_id and left_at is null) >= 20 then
      raise exception 'club_full' using hint = 'A club can have up to 20 members.';
    end if;
  elsif tg_table_name = 'memberships' then
    if (select count(*) from public.memberships ms join public.members m on m.id = ms.member_id
        where ms.person_id = new.person_id and m.left_at is null) >= 3 then
      raise exception 'too_many_clubs' using hint = 'A person can be in up to 3 clubs.';
    end if;
  elsif tg_table_name = 'options' then
    if (select count(*) from public.options where meeting_id = new.meeting_id) >= 10 then
      raise exception 'shortlist_full' using hint = 'Up to 10 options per meeting.';
    end if;
  end if;
  return new;
end $$;
create trigger members_limit     before insert on public.members     for each row execute function public.enforce_limits();
create trigger memberships_limit before insert on public.memberships for each row execute function public.enforce_limits();
create trigger options_limit     before insert on public.options     for each row execute function public.enforce_limits();

-- ---------------------------------------------------------------- access helpers
-- security definer so policies can look across tables without recursing through their own RLS.

create function public.my_member_ids() returns setof uuid
language sql stable security definer set search_path = '' as $$
  select d.member_id
  from public.member_devices d join public.members m on m.id = d.member_id
  where d.auth_user_id = auth.uid() and m.left_at is null
$$;

create function public.my_person_ids() returns setof uuid
language sql stable security definer set search_path = '' as $$
  select person_id from public.person_devices where auth_user_id = auth.uid()
$$;

create function public.is_club_member(cid uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.members m join public.member_devices d on d.member_id = m.id
    where m.club_id = cid and m.left_at is null and d.auth_user_id = auth.uid()
  )
$$;

create function public.is_meeting_member(mid uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select public.is_club_member((select club_id from public.meetings where id = mid))
$$;

create function public.is_my_member_in_meeting(mem uuid, mid uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select mem in (select public.my_member_ids())
     and public.is_meeting_member(mid)
$$;

revoke all on function public.my_member_ids(), public.my_person_ids(), public.is_club_member(uuid),
  public.is_meeting_member(uuid), public.is_my_member_in_meeting(uuid, uuid) from public, anon;
grant execute on function public.my_member_ids(), public.my_person_ids(), public.is_club_member(uuid),
  public.is_meeting_member(uuid), public.is_my_member_in_meeting(uuid, uuid) to authenticated;

-- ---------------------------------------------------------------- row level security
-- Anonymous sign-ins use the `authenticated` role, so every policy targets it; the `anon` role
-- (no session at all) gets nothing.

alter table public.clubs           enable row level security;
alter table public.members         enable row level security;
alter table public.member_devices  enable row level security;
alter table public.people          enable row level security;
alter table public.person_devices  enable row level security;
alter table public.person_settings enable row level security;
alter table public.memberships     enable row level security;
alter table public.books           enable row level security;
alter table public.meetings        enable row level security;
alter table public.rsvps           enable row level security;
alter table public.options         enable row level security;
alter table public.ballots         enable row level security;
alter table public.counts          enable row level security;
alter table public.claims          enable row level security;
alter table public.past_reads      enable row level security;
alter table public.notes           enable row level security;
alter table public.note_reactions  enable row level security;
alter table public.favorites       enable row level security;
alter table public.activity        enable row level security;

-- clubs: members read and edit (name, description, link reset). Created through create_club() later.
create policy "members read their club"   on public.clubs for select to authenticated using (public.is_club_member(id));
create policy "members edit their club"   on public.clubs for update to authenticated using (public.is_club_member(id)) with check (public.is_club_member(id));

-- members: everyone in the club sees the list (including people who left, for note bylines);
-- anyone can rename, reorder, or remove (left_at) — no roles.
create policy "club reads members"        on public.members for select to authenticated using (public.is_club_member(club_id));
create policy "club edits members"        on public.members for update to authenticated using (public.is_club_member(club_id)) with check (public.is_club_member(club_id));

-- devices: you only ever see your own links.
create policy "own member devices"        on public.member_devices for select to authenticated using (auth_user_id = auth.uid());
create policy "own person devices"        on public.person_devices for select to authenticated using (auth_user_id = auth.uid());

-- the person layer is private to the person.
create policy "own person"                on public.people for select to authenticated using (id in (select public.my_person_ids()));
create policy "own settings read"         on public.person_settings for select to authenticated using (person_id in (select public.my_person_ids()));
create policy "own settings write"        on public.person_settings for update to authenticated using (person_id in (select public.my_person_ids())) with check (person_id in (select public.my_person_ids()));
create policy "own settings insert"       on public.person_settings for insert to authenticated with check (person_id in (select public.my_person_ids()));
create policy "own memberships read"      on public.memberships for select to authenticated using (person_id in (select public.my_person_ids()));
create policy "own memberships reorder"   on public.memberships for update to authenticated using (person_id in (select public.my_person_ids())) with check (person_id in (select public.my_person_ids()));

-- books: a shared catalogue; written only by the server (service role) after a lookup.
create policy "books are readable"        on public.books for select to authenticated using (true);

-- meetings: the club books and edits them.
create policy "club reads meetings"       on public.meetings for select to authenticated using (public.is_club_member(club_id));
create policy "club books meetings"       on public.meetings for insert to authenticated with check (public.is_club_member(club_id));
create policy "club edits meetings"       on public.meetings for update to authenticated using (public.is_club_member(club_id)) with check (public.is_club_member(club_id));

-- rsvps and claims: everyone in the club sees them; you set only your own.
create policy "club reads rsvps"          on public.rsvps for select to authenticated using (public.is_meeting_member(meeting_id));
create policy "own rsvp insert"           on public.rsvps for insert to authenticated with check (public.is_my_member_in_meeting(member_id, meeting_id));
create policy "own rsvp update"           on public.rsvps for update to authenticated using (public.is_my_member_in_meeting(member_id, meeting_id)) with check (public.is_my_member_in_meeting(member_id, meeting_id));
create policy "own rsvp delete"           on public.rsvps for delete to authenticated using (public.is_my_member_in_meeting(member_id, meeting_id));

create policy "club reads claims"         on public.claims for select to authenticated using (public.is_meeting_member(meeting_id));
create policy "own claim insert"          on public.claims for insert to authenticated with check (public.is_my_member_in_meeting(member_id, meeting_id));
create policy "own claim update"          on public.claims for update to authenticated using (public.is_my_member_in_meeting(member_id, meeting_id)) with check (public.is_my_member_in_meeting(member_id, meeting_id));
create policy "own claim delete"          on public.claims for delete to authenticated using (public.is_my_member_in_meeting(member_id, meeting_id));

-- shortlist: anyone in the club adds, edits, removes.
create policy "club reads options"        on public.options for select to authenticated using (public.is_meeting_member(meeting_id));
create policy "club adds options"         on public.options for insert to authenticated with check (public.is_meeting_member(meeting_id) and (added_by is null or added_by in (select public.my_member_ids())));
create policy "club edits options"        on public.options for update to authenticated using (public.is_meeting_member(meeting_id)) with check (public.is_meeting_member(meeting_id));
create policy "club removes options"      on public.options for delete to authenticated using (public.is_meeting_member(meeting_id));

-- ballots: sealed. You read and write only your own; nobody else's, ever.
-- The count reads all ballots through a security-definer function (milestone 6).
create policy "own ballot read"           on public.ballots for select to authenticated using (public.is_my_member_in_meeting(member_id, meeting_id));
create policy "own ballot insert"         on public.ballots for insert to authenticated with check (public.is_my_member_in_meeting(member_id, meeting_id));
create policy "own ballot update"         on public.ballots for update to authenticated using (public.is_my_member_in_meeting(member_id, meeting_id)) with check (public.is_my_member_in_meeting(member_id, meeting_id));

-- counts: the club watches together; written by the count function (milestone 6).
create policy "club reads counts"         on public.counts for select to authenticated using (public.is_meeting_member(meeting_id));

-- what we've read
create policy "club reads shelf"          on public.past_reads for select to authenticated using (public.is_club_member(club_id));
create policy "club adds to shelf"        on public.past_reads for insert to authenticated with check (public.is_club_member(club_id));
create policy "club edits shelf"          on public.past_reads for update to authenticated using (public.is_club_member(club_id)) with check (public.is_club_member(club_id));
create policy "club removes from shelf"   on public.past_reads for delete to authenticated using (public.is_club_member(club_id));

-- notes: the club reads; you write and delete only your own; no editing others'.
create policy "club reads notes"          on public.notes for select to authenticated using (public.is_club_member(club_id));
create policy "own note insert"           on public.notes for insert to authenticated with check (public.is_club_member(club_id) and member_id in (select public.my_member_ids()) and (select club_id from public.members where id = member_id) = club_id);
create policy "own note delete"           on public.notes for delete to authenticated using (member_id in (select public.my_member_ids()));

create policy "club reads stickers"       on public.note_reactions for select to authenticated using (public.is_club_member((select club_id from public.notes where id = note_id)));
create policy "own sticker on"            on public.note_reactions for insert to authenticated with check (member_id in (select public.my_member_ids()) and public.is_club_member((select club_id from public.notes where id = note_id)));
create policy "own sticker off"           on public.note_reactions for delete to authenticated using (member_id in (select public.my_member_ids()));

-- favorites: private to the membership.
create policy "own favorites read"        on public.favorites for select to authenticated using (member_id in (select public.my_member_ids()));
create policy "own favorites add"         on public.favorites for insert to authenticated with check (member_id in (select public.my_member_ids()));
create policy "own favorites remove"      on public.favorites for delete to authenticated using (member_id in (select public.my_member_ids()));

-- recent changes: the club reads; you write entries in your own name.
create policy "club reads activity"       on public.activity for select to authenticated using (public.is_club_member(club_id));
create policy "own activity insert"       on public.activity for insert to authenticated with check (public.is_club_member(club_id) and actor_member_id in (select public.my_member_ids()));

-- ---------------------------------------------------------------- realtime (live count, RSVPs, bring list)
alter publication supabase_realtime add table public.counts, public.rsvps, public.claims;
