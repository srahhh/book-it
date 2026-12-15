-- Milestone 9: Profile, Club and Ranked history.
-- Everything that changes the club for everyone goes through a function here, so it lands in Recent changes
-- with the name of whoever did it (brief: "No roles. Anyone in the club can do anything ... every significant
-- change is written to the club's Recent changes log with the actor's name").

-- ---------------------------------------------------------------- settings that belong to the person

alter table public.person_settings
  add constraint dietary_known check (dietary <@ array['Vegetarian','Vegan','Gluten-free','No dairy','No nuts','No alcohol']::text[]),
  add constraint remind_known  check (remind  <@ array['week','day']::text[]);

-- ---------------------------------------------------------------- the club's name and description

create function public.update_club(cid uuid, new_name text, new_description text) returns void
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := public.my_member_in(cid);
  who text;
  c public.clubs;
begin
  if me is null then raise exception 'not_a_member'; end if;
  new_name := trim(coalesce(new_name, ''));
  new_description := trim(coalesce(new_description, ''));
  if new_name = '' then raise exception 'club_name_required'; end if;
  select * into c from public.clubs where id = cid;
  select name into who from public.members where id = me;
  update public.clubs set name = left(new_name, 80), description = left(new_description, 500) where id = cid;
  if c.name is distinct from left(new_name, 80) then
    perform public.log_activity(cid, me, who || ' renamed the club to “' || left(new_name, 80) || '”');
  end if;
  if c.description is distinct from left(new_description, 500) then
    perform public.log_activity(cid, me, who || ' changed the description');
  end if;
end $$;

-- ---------------------------------------------------------------- the club link

create function public.reset_link(cid uuid) returns text
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := public.my_member_in(cid);
  tok text := replace(gen_random_uuid()::text, '-', '');
begin
  if me is null then raise exception 'not_a_member'; end if;
  update public.clubs set link_token = tok where id = cid;
  perform public.log_activity(cid, me, (select name from public.members where id = me) || ' reset the club link');
  return tok;
end $$;

-- ---------------------------------------------------------------- hosting order

-- ids: every current member, in the new order (whoever hosts next first).
create function public.set_hosting_order(cid uuid, ids uuid[]) returns void
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := public.my_member_in(cid);
begin
  if me is null then raise exception 'not_a_member'; end if;
  if array_length(ids, 1) is distinct from (select count(*)::int from public.members where club_id = cid and left_at is null)
     or exists (select 1 from unnest(ids) i where not exists (
       select 1 from public.members where id = i and club_id = cid and left_at is null))
     or (select count(distinct i) from unnest(ids) i) <> array_length(ids, 1) then
    raise exception 'members_changed';
  end if;
  update public.members m set hosting_position = o.n - 1
    from unnest(ids) with ordinality as o(i, n) where m.id = o.i;
  perform public.log_activity(cid, me, (select name from public.members where id = me) || ' changed the hosting order');
end $$;

-- ---------------------------------------------------------------- leaving and removing

-- Takes a member out: off the member list and the hosting order, out of the upcoming meeting's
-- RSVPs, bring list and (until the count is official) the vote. Their notes and stickers stay.
-- Their other clubs move up (secondary becomes primary).
create function public.drop_member(mem uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare
  cid uuid := (select club_id from public.members where id = mem);
  pid uuid := (select person_id from public.memberships where member_id = mem);
begin
  update public.members set left_at = now(), hosting_position = null where id = mem;
  delete from public.rsvps r using public.meetings mt where r.meeting_id = mt.id and mt.club_id = cid and mt.status = 'upcoming' and r.member_id = mem;
  delete from public.claims c using public.meetings mt where c.meeting_id = mt.id and mt.club_id = cid and mt.status = 'upcoming' and c.member_id = mem;
  delete from public.ballots b using public.meetings mt where b.meeting_id = mt.id and mt.club_id = cid and mt.status = 'upcoming' and b.member_id = mem
    and not exists (select 1 from public.counts k where k.meeting_id = mt.id and k.confirmed_at is not null);
  delete from public.memberships where member_id = mem;
  if pid is not null then
    update public.memberships ms set sort_order = o.n
      from (select member_id, row_number() over (order by sort_order) n from public.memberships where person_id = pid) o
      where ms.member_id = o.member_id;
  end if;
end $$;
revoke all on function public.drop_member(uuid) from public, anon, authenticated;

create function public.leave_club(cid uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := public.my_member_in(cid);
begin
  if me is null then raise exception 'not_a_member'; end if;
  if (select count(*) from public.members where club_id = cid and left_at is null) < 2 then raise exception 'last_member'; end if;
  perform public.log_activity(cid, me, (select name from public.members where id = me) || ' left the club');
  perform public.drop_member(me);
end $$;

create function public.remove_member(cid uuid, mem uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := public.my_member_in(cid);
begin
  if me is null then raise exception 'not_a_member'; end if;
  if mem = me then raise exception 'use_leave'; end if;
  if not exists (select 1 from public.members where id = mem and club_id = cid and left_at is null) then raise exception 'not_in_club'; end if;
  perform public.log_activity(cid, me, (select name from public.members where id = me) || ' removed ' || (select name from public.members where id = mem));
  perform public.drop_member(mem);
end $$;

-- ---------------------------------------------------------------- you

create function public.set_my_name(cid uuid, new_name text) returns void
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := public.my_member_in(cid);
  was text := (select name from public.members where id = me);
begin
  if me is null then raise exception 'not_a_member'; end if;
  new_name := left(trim(coalesce(new_name, '')), 40);
  if new_name = '' then raise exception 'name_required'; end if;
  if new_name is distinct from was then
    update public.members set name = new_name where id = me;
    perform public.log_activity(cid, me, was || ' changed their name to ' || new_name);
  end if;
end $$;

-- ids: this person's current memberships, primary first. Only changes what they see.
create function public.order_my_clubs(ids uuid[]) returns void
language plpgsql security definer set search_path = '' as $$
declare
  pid uuid := public.my_person_id();
begin
  if pid is null then raise exception 'not_signed_in'; end if;
  if (select count(*) from public.memberships where person_id = pid) <> array_length(ids, 1)
     or exists (select 1 from unnest(ids) i where not exists (select 1 from public.memberships where person_id = pid and member_id = i)) then
    raise exception 'clubs_changed';
  end if;
  update public.memberships ms set sort_order = o.n from unnest(ids) with ordinality as o(i, n)
    where ms.person_id = pid and ms.member_id = o.i;
end $$;

-- Favorites are your own, from your club's shelf.
drop policy "own favorites add" on public.favorites;
create policy "own favorites add" on public.favorites for insert to authenticated with check (
  member_id in (select public.my_member_ids())
  and exists (select 1 from public.past_reads p join public.members m on m.club_id = p.club_id
              where m.id = member_id and p.book_id = favorites.book_id));

-- A member's own settings row, in case a device's person was made before settings existed.
insert into public.person_settings (person_id) select id from public.people on conflict do nothing;
