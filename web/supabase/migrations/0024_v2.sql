-- Book It v2 (Dec 29, 2026): star ratings, labelled reactions and reaction-only notes,
-- and talk on the shortlist ("I've read this" and comments, with a heads-up for the host).
-- Safe to run once on top of 0001–0023.

-- ---------------------------------------------------------------- ratings
-- Your 1–5 stars for a book the club read. Rows are private to you; the club only ever sees
-- the average and how many people rated (club_ratings below).
create table if not exists public.ratings (
  member_id  uuid not null references public.members on delete cascade,
  club_id    uuid not null references public.clubs on delete cascade,
  book_id    uuid not null references public.books,
  stars      smallint not null check (stars between 1 and 5),
  updated_at timestamptz not null default now(),
  primary key (member_id, book_id)
);
create index if not exists ratings_club_book on public.ratings (club_id, book_id);
alter table public.ratings enable row level security;

drop policy if exists "own ratings read" on public.ratings;
drop policy if exists "own ratings add" on public.ratings;
drop policy if exists "own ratings change" on public.ratings;
drop policy if exists "own ratings remove" on public.ratings;
create policy "own ratings read"   on public.ratings for select to authenticated using (member_id in (select public.my_member_ids()));
create policy "own ratings add"    on public.ratings for insert to authenticated
  with check (member_id in (select public.my_member_ids()) and public.is_club_member(club_id));
create policy "own ratings change" on public.ratings for update to authenticated
  using (member_id in (select public.my_member_ids())) with check (member_id in (select public.my_member_ids()) and public.is_club_member(club_id));
create policy "own ratings remove" on public.ratings for delete to authenticated using (member_id in (select public.my_member_ids()));

-- The club's average per book, for members of that club. Nobody's own stars leave their rows.
create or replace function public.club_ratings(cid uuid)
returns table (book_id uuid, average numeric, n int)
language sql stable security definer set search_path = '' as $$
  select r.book_id, round(avg(r.stars)::numeric, 2), count(*)::int
  from public.ratings r join public.members m on m.id = r.member_id
  where r.club_id = cid and m.left_at is null and public.is_club_member(cid)
  group by r.book_id
$$;
revoke all on function public.club_ratings(uuid) from public, anon;
grant execute on function public.club_ratings(uuid) to authenticated;

-- Faves fold into ratings: every favorite becomes five stars (the Faves list is now "Your ratings").
insert into public.ratings (member_id, club_id, book_id, stars)
select f.member_id, m.club_id, f.book_id, 5
from public.favorites f join public.members m on m.id = f.member_id
on conflict (member_id, book_id) do nothing;

-- ---------------------------------------------------------------- reactions
-- Five new reactions, and your own note can carry reactions as labels ("Cried so hard"),
-- with or without words.
do $$
declare c text;
begin
  for c in select conname from pg_constraint
    where conrelid = 'public.note_reactions'::regclass and contype = 'c' and pg_get_constraintdef(oid) like '%sticker_key%'
  loop execute format('alter table public.note_reactions drop constraint %I', c); end loop;
  for c in select conname from pg_constraint
    where conrelid = 'public.notes'::regclass and contype = 'c' and pg_get_constraintdef(oid) like '%length(TRIM(BOTH FROM text))%'
  loop execute format('alter table public.notes drop constraint %I', c); end loop;
end $$;

alter table public.note_reactions add constraint note_reactions_sticker_key_check check (sticker_key in
  ('heart','sparkle','hundred','fire','point','cry','laugh','wild','ohmy','dizzy','hawt','mind','meh','quote','wine','book','star'));

alter table public.notes add column if not exists tags text[] not null default '{}';
alter table public.notes drop constraint if exists notes_tags_check;
alter table public.notes add constraint notes_tags_check check (
  tags <@ array['heart','sparkle','fire','point','cry','laugh','wild','ohmy','dizzy','hawt','mind','meh','quote','wine','book','star']::text[]
  and cardinality(tags) <= 17);
alter table public.notes drop constraint if exists notes_text_check;
alter table public.notes add constraint notes_text_check check (
  length(text) <= 2000 and (length(trim(text)) >= 1 or cardinality(tags) >= 1));

-- ---------------------------------------------------------------- talk on the shortlist
-- Comments on a book option, and "I've read this" (which also gives the host a heads-up).
create table if not exists public.option_comments (
  id         uuid primary key default gen_random_uuid(),
  option_id  uuid not null references public.options on delete cascade,
  member_id  uuid not null references public.members on delete cascade,
  text       text not null check (length(trim(text)) between 1 and 300),
  created_at timestamptz not null default now()
);
create index if not exists option_comments_option on public.option_comments (option_id, created_at);

create table if not exists public.option_reads (
  option_id  uuid not null references public.options on delete cascade,
  member_id  uuid not null references public.members on delete cascade,
  created_at timestamptz not null default now(),
  primary key (option_id, member_id)
);

alter table public.option_comments enable row level security;
alter table public.option_reads enable row level security;

create or replace function public.option_meeting(oid uuid) returns uuid
language sql stable security definer set search_path = '' as $$
  select meeting_id from public.options where id = oid
$$;
revoke all on function public.option_meeting(uuid) from public, anon;
grant execute on function public.option_meeting(uuid) to authenticated;

drop policy if exists "club reads option comments" on public.option_comments;
drop policy if exists "own option comments add" on public.option_comments;
drop policy if exists "own option comments remove" on public.option_comments;
create policy "club reads option comments" on public.option_comments for select to authenticated using (public.is_meeting_member(public.option_meeting(option_id)));
create policy "own option comments add"    on public.option_comments for insert to authenticated
  with check (public.is_my_member_in_meeting(member_id, public.option_meeting(option_id)));
create policy "own option comments remove" on public.option_comments for delete to authenticated using (member_id in (select public.my_member_ids()));

drop policy if exists "club reads option reads" on public.option_reads;
drop policy if exists "own option reads add" on public.option_reads;
drop policy if exists "own option reads remove" on public.option_reads;
create policy "club reads option reads" on public.option_reads for select to authenticated using (public.is_meeting_member(public.option_meeting(option_id)));
create policy "own option reads add"    on public.option_reads for insert to authenticated
  with check (public.is_my_member_in_meeting(member_id, public.option_meeting(option_id)));
create policy "own option reads remove" on public.option_reads for delete to authenticated using (member_id in (select public.my_member_ids()));

grant select, insert, update, delete on public.ratings, public.option_comments, public.option_reads to authenticated;
do $$ begin
  alter publication supabase_realtime add table public.option_comments, public.option_reads;
exception when duplicate_object then null; end $$;
