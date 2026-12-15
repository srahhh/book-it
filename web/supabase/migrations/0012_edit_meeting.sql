-- Notes on the official pick as soon as it's official (it's the book everyone starts reading),
-- and changing the upcoming meeting's date, time or place (anyone can; it's logged).

create or replace function public.note_book_in_club() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if not exists (select 1 from public.meetings where club_id = new.club_id and reading_book_id = new.book_id)
     and not exists (select 1 from public.past_reads where club_id = new.club_id and book_id = new.book_id)
     and not exists (select 1 from public.counts c join public.meetings m on m.id = c.meeting_id
                     where m.club_id = new.club_id and c.confirmed_at is not null and c.winner_book_id = new.book_id) then
    raise exception 'book_not_in_club';
  end if;
  return new;
end $$;

create function public.update_meeting(mid uuid, meeting_date date, meeting_time time, meeting_place text) returns void
language plpgsql security definer set search_path = '' as $$
declare
  mt public.meetings;
  me uuid;
  tz text;
  who text;
  starts timestamptz;
begin
  select * into mt from public.meetings where id = mid;
  if not found then raise exception 'not_a_member'; end if;
  me := public.my_member_in(mt.club_id);
  if me is null then raise exception 'not_a_member'; end if;
  if mt.status <> 'upcoming' then raise exception 'meeting_over'; end if;
  if meeting_date is null then raise exception 'date_required'; end if;
  select timezone into tz from public.clubs where id = mt.club_id;
  select name into who from public.members where id = me;
  starts := (meeting_date + coalesce(meeting_time, '18:00'::time)) at time zone tz;
  meeting_place := left(trim(coalesce(meeting_place, '')), 120);
  update public.meetings set starts_at = starts, place = meeting_place where id = mid;
  if starts is distinct from mt.starts_at then
    perform public.log_activity(mt.club_id, me, who || ' moved the meeting to '
      || to_char(starts at time zone tz, 'Dy Mon FMDD') || ' at ' || lower(to_char(starts at time zone tz, 'FMHH12:MI am')));
  end if;
  if meeting_place is distinct from mt.place then
    perform public.log_activity(mt.club_id, me, who || case when meeting_place = '' then ' cleared the place' else ' set the place: ' || meeting_place end);
  end if;
end $$;
