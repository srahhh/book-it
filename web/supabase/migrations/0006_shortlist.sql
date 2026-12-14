-- Book It, milestone 5: the shortlist and ranking.
-- Run after 0001–0005 (Supabase → SQL Editor).

-- ---------------------------------------------------------------- make_book_full (internal)
-- A book with everything the server's lookup found. Covers only from Open Library; links only https.

create function public.make_book_full(book_title text, book_author text, cover text, book_pages int,
                                      book_genre text, book_description text, source text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  bid uuid;
begin
  insert into public.books (title, author, cover_url, pages, genre, description, source_url)
    values (trim(book_title), nullif(trim(coalesce(book_author, '')), ''),
            case when cover ~ '^https://covers\.openlibrary\.org/b/id/[0-9]+-[SML]\.jpg$' then cover end,
            case when book_pages between 1 and 10000 then book_pages end,
            nullif(left(trim(coalesce(book_genre, '')), 40), ''),
            nullif(left(trim(coalesce(book_description, '')), 2000), ''),
            case when source ~ '^https://[^\s]+$' and length(source) <= 500 then source end)
    returning id into bid;
  return bid;
end $$;
revoke all on function public.make_book_full(text, text, text, int, text, text, text) from public, anon, authenticated;

-- ---------------------------------------------------------------- add_option
-- Add a book to the next meeting's shortlist (up to 10, enforced by trigger), with an optional note.

create function public.add_option(mid uuid, book_title text, book_author text default null, cover text default null,
                                  book_pages int default null, book_genre text default null,
                                  book_description text default null, source text default null,
                                  option_note text default null) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  m public.meetings;
  me uuid;
  bid uuid;
  oid uuid;
begin
  select * into m from public.meetings where id = mid;
  me := public.my_member_in(m.club_id);
  if me is null then raise exception 'not_a_member'; end if;
  if m.status <> 'upcoming' then raise exception 'meeting_over'; end if;
  if length(trim(coalesce(book_title, ''))) = 0 then raise exception 'title_required'; end if;
  if length(coalesce(option_note, '')) > 500 then raise exception 'note_too_long'; end if;
  if exists (select 1 from public.options o join public.books b on b.id = o.book_id
             where o.meeting_id = mid and lower(b.title) = lower(trim(book_title))) then
    raise exception 'already_on_shortlist';
  end if;

  bid := public.make_book_full(book_title, book_author, cover, book_pages, book_genre, book_description, source);
  insert into public.options (meeting_id, book_id, added_by, note, position)
    values (mid, bid, me, nullif(trim(coalesce(option_note, '')), ''),
            coalesce((select max(position) + 1 from public.options where meeting_id = mid), 0))
    returning id into oid;                                   -- the 10-option limit is enforced by trigger
  perform public.log_activity(m.club_id, me, (select name from public.members where id = me) || ' added ' || trim(book_title) || ' to the shortlist');
  return oid;
end $$;

-- ---------------------------------------------------------------- seal_ballot
-- Your ranking: every option on the shortlist, each once, most wanted first. Sealed: only you can read it.

create function public.seal_ballot(mid uuid, ranking uuid[]) returns void
language plpgsql security definer set search_path = '' as $$
declare
  m public.meetings;
  me uuid;
  opts uuid[];
begin
  select * into m from public.meetings where id = mid;
  me := public.my_member_in(m.club_id);
  if me is null then raise exception 'not_a_member'; end if;
  if m.status <> 'upcoming' then raise exception 'meeting_over'; end if;
  select coalesce(array_agg(id), '{}') into opts from public.options where meeting_id = mid;
  if cardinality(opts) < 2 then raise exception 'need_two_options'; end if;
  if cardinality(ranking) <> cardinality(opts) or cardinality(ranking) <> (select count(distinct x) from unnest(ranking) x)
     or not (ranking <@ opts) then
    raise exception 'rank_every_option';
  end if;
  insert into public.ballots (meeting_id, member_id, ranking, sealed_at) values (mid, me, ranking, now())
    on conflict (meeting_id, member_id) do update set ranking = excluded.ranking, sealed_at = excluded.sealed_at;
end $$;

-- ---------------------------------------------------------------- ballot_count
-- How many ballots are in, without showing anyone's.

create function public.ballot_count(mid uuid) returns int
language sql stable security definer set search_path = '' as $$
  select case when public.is_meeting_member(mid) then (select count(*)::int from public.ballots where meeting_id = mid) end
$$;

-- ---------------------------------------------------------------- permissions

revoke all on function public.add_option(uuid, text, text, text, int, text, text, text, text),
  public.seal_ballot(uuid, uuid[]), public.ballot_count(uuid) from public;
grant execute on function public.add_option(uuid, text, text, text, int, text, text, text, text),
  public.seal_ballot(uuid, uuid[]), public.ballot_count(uuid) to authenticated;
