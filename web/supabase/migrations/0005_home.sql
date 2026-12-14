-- Book It, milestone 4: Home with a booked meeting.
-- Run after 0001–0004 (Supabase → SQL Editor).

-- ---------------------------------------------------------------- make_book (internal)
-- Books come from the server's Open Library lookup. Only Open Library cover images are kept,
-- so a member can't point a cover at any address on the web.

create function public.make_book(book_title text, book_author text, cover text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  bid uuid;
begin
  insert into public.books (title, author, cover_url)
    values (trim(book_title), nullif(trim(coalesce(book_author, '')), ''),
            case when cover ~ '^https://covers\.openlibrary\.org/b/id/[0-9]+-[SML]\.jpg$' then cover end)
    returning id into bid;
  return bid;
end $$;
revoke all on function public.make_book(text, text, text) from public, anon, authenticated;

-- ---------------------------------------------------------------- set_meeting_book, now with a cover

drop function public.set_meeting_book(uuid, text, text);
create function public.set_meeting_book(mid uuid, book_title text, book_author text default null, cover text default null) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  cid uuid := (select club_id from public.meetings where id = mid);
  me uuid := public.my_member_in(cid);
  bid uuid;
begin
  if me is null then raise exception 'not_a_member'; end if;
  if length(trim(coalesce(book_title, ''))) = 0 then raise exception 'title_required'; end if;
  bid := public.make_book(book_title, book_author, cover);
  update public.meetings set reading_book_id = bid, decide_together = false where id = mid;
  perform public.log_activity(cid, me, (select name from public.members where id = me) || ' set the book: ' || trim(book_title));
  return bid;
end $$;

-- ---------------------------------------------------------------- settle_club
-- A meeting is over once it's three hours in and its day has ended in the club's time zone
-- (and at least six hours after it started, so a late meeting still gets its "three hours in" window).
-- Then it's marked done and its book lands in What we've read. Home calls this as it loads.

create function public.settle_club(cid uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare
  tz text;
  m public.meetings;
begin
  if public.my_member_in(cid) is null then return; end if;
  select timezone into tz from public.clubs where id = cid;
  select * into m from public.meetings
    where club_id = cid and status = 'upcoming'
      and now() >= greatest(starts_at + interval '6 hours',
                            (((starts_at at time zone tz)::date + 1)::timestamp at time zone tz))
    for update;
  if not found then return; end if;
  update public.meetings set status = 'done' where id = m.id;
  if m.reading_book_id is not null then
    insert into public.past_reads (club_id, book_id, meeting_id, hosted_by, read_on)
      values (cid, m.reading_book_id, m.id, m.host_member_id, (m.starts_at at time zone tz)::date)
      on conflict (club_id, book_id) do nothing;
  end if;
end $$;

-- ---------------------------------------------------------------- add_past_read
-- "Add a book" on the shelf, for books the club read before Book It.

create function public.add_past_read(cid uuid, book_title text, book_author text default null,
                                     cover text default null, read_month date default null) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := public.my_member_in(cid);
  bid uuid;
begin
  if me is null then raise exception 'not_a_member'; end if;
  if length(trim(coalesce(book_title, ''))) = 0 then raise exception 'title_required'; end if;
  if exists (select 1 from public.past_reads pr join public.books b on b.id = pr.book_id
             where pr.club_id = cid and lower(b.title) = lower(trim(book_title))) then
    raise exception 'already_on_shelf';
  end if;
  bid := public.make_book(book_title, book_author, cover);
  insert into public.past_reads (club_id, book_id, read_on, added_by_hand)
    values (cid, bid, date_trunc('month', read_month)::date, true);
  perform public.log_activity(cid, me, (select name from public.members where id = me) || ' added ' || trim(book_title) || ' to What we''ve read');
  return bid;
end $$;

-- ---------------------------------------------------------------- permissions

revoke all on function public.set_meeting_book(uuid, text, text, text), public.settle_club(uuid),
  public.add_past_read(uuid, text, text, text, date) from public;
grant execute on function public.set_meeting_book(uuid, text, text, text), public.settle_club(uuid),
  public.add_past_read(uuid, text, text, text, date) to authenticated;
