-- Book It, milestone 2: starting a club, booking a meeting, setting the book.
-- Run after 0001 and 0002 (Supabase → SQL Editor).
--
-- These are security-definer functions so a device can do things RLS alone can't express
-- (create a club and become its first member in one step), while still checking that the
-- caller is a member wherever it matters.

-- ---------------------------------------------------------------- columns

alter table public.clubs
  add column timezone       text not null default 'America/Los_Angeles',  -- set from the founder's browser; meeting times are shown in it
  add column link_shared_at timestamptz;                                   -- the "Invite your people" step is done once someone shares the link

alter table public.meetings
  add column decide_together boolean not null default false;  -- "Decide together": the first book is picked at the meeting

-- ---------------------------------------------------------------- helpers

create function public.my_person_id() returns uuid
language sql stable security definer set search_path = '' as $$
  select person_id from public.person_devices where auth_user_id = auth.uid() limit 1
$$;

create function public.my_member_in(cid uuid) returns uuid
language sql stable security definer set search_path = '' as $$
  select m.id from public.members m join public.member_devices d on d.member_id = m.id
  where m.club_id = cid and m.left_at is null and d.auth_user_id = auth.uid()
  limit 1
$$;

create function public.log_activity(cid uuid, actor uuid, what text) returns void
language sql security definer set search_path = '' as $$
  insert into public.activity (club_id, actor_member_id, text) values (cid, actor, what)
$$;
revoke all on function public.log_activity(uuid, uuid, text) from public, anon, authenticated;

-- ---------------------------------------------------------------- create_club
-- Makes the club, this device's member (first in the hosting order), the person if this device
-- doesn't have one yet, and the membership in the next free slot (max 3, enforced by trigger).

create function public.create_club(
  club_name text,
  club_description text default '',
  member_name text default '',
  member_avatar text default null,
  club_timezone text default 'America/Los_Angeles'
) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := auth.uid();
  pid uuid;
  cid uuid;
  mid uuid;
  slot int;
begin
  if uid is null then raise exception 'not_signed_in'; end if;
  if length(trim(coalesce(member_name, ''))) = 0 then raise exception 'name_required'; end if;
  if length(trim(coalesce(club_name, ''))) = 0 then raise exception 'club_name_required'; end if;
  if club_timezone is null or not exists (select 1 from pg_timezone_names where name = club_timezone) then
    club_timezone := 'America/Los_Angeles';
  end if;

  pid := public.my_person_id();
  if pid is null then
    insert into public.people default values returning id into pid;
    insert into public.person_devices (person_id, auth_user_id) values (pid, uid);
    insert into public.person_settings (person_id) values (pid);
  end if;

  select coalesce(max(ms.sort_order), 0) + 1 into slot
  from public.memberships ms join public.members m on m.id = ms.member_id
  where ms.person_id = pid and m.left_at is null;
  if slot > 3 then raise exception 'too_many_clubs' using hint = 'A person can be in up to 3 clubs.'; end if;

  insert into public.clubs (name, description, timezone)
    values (trim(club_name), trim(coalesce(club_description, '')), club_timezone)
    returning id into cid;
  insert into public.members (club_id, name, avatar_key, hosting_position)
    values (cid, trim(member_name), nullif(member_avatar, ''), 0)
    returning id into mid;
  insert into public.member_devices (member_id, auth_user_id) values (mid, uid);
  insert into public.memberships (person_id, member_id, sort_order) values (pid, mid, slot);

  perform public.log_activity(cid, mid, trim(member_name) || ' started the club');
  return cid;
end $$;

-- ---------------------------------------------------------------- book_meeting
-- Books the club's next meeting. Date and time are local to the club's timezone.
-- If a meeting is still upcoming it's closed first, and the book it read moves to What we've read.

create function public.book_meeting(
  cid uuid,
  meeting_date date,
  meeting_time time default '18:00',
  host uuid default null,
  meeting_place text default ''
) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := public.my_member_in(cid);
  tz text;
  prev public.meetings;
  mid uuid;
  host_name text;
begin
  if me is null then raise exception 'not_a_member'; end if;
  if meeting_date is null then raise exception 'date_required'; end if;
  if host is not null and not exists (select 1 from public.members where id = host and club_id = cid and left_at is null) then
    raise exception 'host_not_in_club';
  end if;
  select timezone into tz from public.clubs where id = cid;

  select * into prev from public.meetings where club_id = cid and status = 'upcoming' for update;
  if found then
    update public.meetings set status = 'done' where id = prev.id;
    if prev.reading_book_id is not null then
      insert into public.past_reads (club_id, book_id, meeting_id, hosted_by, read_on)
        values (cid, prev.reading_book_id, prev.id, prev.host_member_id, (prev.starts_at at time zone tz)::date)
        on conflict (club_id, book_id) do nothing;
    end if;
  end if;

  insert into public.meetings (club_id, starts_at, place, host_member_id)
    values (cid, (meeting_date + coalesce(meeting_time, '18:00'::time)) at time zone tz, coalesce(meeting_place, ''), coalesce(host, me))
    returning id into mid;

  select name into host_name from public.members where id = coalesce(host, me);
  perform public.log_activity(cid, me, (select name from public.members where id = me) || ' booked '
    || to_char(meeting_date, 'Dy Mon FMDD') || ', hosted by ' || host_name);
  return mid;
end $$;

-- ---------------------------------------------------------------- set_meeting_book
-- Sets the book for a meeting by hand (title, optional author): the "I'll pick it now" path.
-- Lookups from Open Library / Google Books come in milestone 5.

create function public.set_meeting_book(mid uuid, book_title text, book_author text default null) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  cid uuid := (select club_id from public.meetings where id = mid);
  me uuid := public.my_member_in(cid);
  bid uuid;
begin
  if me is null then raise exception 'not_a_member'; end if;
  if length(trim(coalesce(book_title, ''))) = 0 then raise exception 'title_required'; end if;
  insert into public.books (title, author) values (trim(book_title), nullif(trim(coalesce(book_author, '')), ''))
    returning id into bid;
  update public.meetings set reading_book_id = bid, decide_together = false where id = mid;
  perform public.log_activity(cid, me, (select name from public.members where id = me) || ' set the book: ' || trim(book_title));
  return bid;
end $$;

-- ---------------------------------------------------------------- permissions

revoke all on function public.my_person_id(), public.my_member_in(uuid),
  public.create_club(text, text, text, text, text),
  public.book_meeting(uuid, date, time, uuid, text),
  public.set_meeting_book(uuid, text, text) from public, anon;
grant execute on function public.my_person_id(), public.my_member_in(uuid),
  public.create_club(text, text, text, text, text),
  public.book_meeting(uuid, date, time, uuid, text),
  public.set_meeting_book(uuid, text, text) to authenticated;
