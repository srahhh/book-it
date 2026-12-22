-- The invite's "Next up" card reads the same book Home does.
-- Home shows the book set on the upcoming meeting, or else that meeting's official pick
-- (lib/home.ts, app/(club)/page.tsx), because everyone starts reading the pick right away.
-- get_invite (0004) only read meetings.reading_book_id, so after a count was made official
-- the invite still said "Book to be decided" while Home said "Reading <pick>".

create or replace function public.get_invite(token text, from_member uuid default null) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  c public.clubs;
  m public.meetings;
  inviter text;
  host_name text;
  book jsonb;
  n int;
  pid uuid := public.my_person_id();
begin
  select * into c from public.clubs where link_token = token;
  if not found then return null; end if;

  select count(*) into n from public.members where club_id = c.id and left_at is null;
  select name into inviter from public.members where id = from_member and club_id = c.id and left_at is null;
  select * into m from public.meetings where club_id = c.id and status = 'upcoming';
  if found then
    select name into host_name from public.members where id = m.host_member_id;
    select jsonb_build_object('title', b.title, 'author', b.author) into book
      from public.books b
     where b.id = coalesce(
       m.reading_book_id,
       (select ct.winner_book_id from public.counts ct where ct.meeting_id = m.id and ct.confirmed_at is not null));
  end if;

  return jsonb_build_object(
    'club_id', c.id,
    'name', c.name,
    'description', c.description,
    'timezone', c.timezone,
    'member_count', n,
    'full', n >= 20,
    'inviter', inviter,
    'meeting', case when m.id is null then null else jsonb_build_object(
      'starts_at', m.starts_at, 'place', m.place, 'host', host_name, 'book', book, 'decide_together', m.decide_together) end,
    'already_member', public.my_member_in(c.id) is not null,
    'my_club_count', case when pid is null then 0 else (
      select count(*) from public.memberships ms join public.members mm on mm.id = ms.member_id
      where ms.person_id = pid and mm.left_at is null) end
  );
end $$;
