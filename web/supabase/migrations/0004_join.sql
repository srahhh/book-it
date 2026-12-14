-- Book It, milestone 3: invites, joining, "I'm already a member".
-- Run after 0001–0003 (Supabase → SQL Editor).

-- A device that says "I'm already a member" on a new device gets a membership of its own for that one
-- club, rather than taking over the original person's identity (which would open their other clubs too).
-- So one member can now be held by more than one person.
alter table public.memberships drop constraint if exists memberships_member_id_key;

-- ---------------------------------------------------------------- get_invite
-- What the invite screen shows. Callable without a session (link previews, first visit), because the
-- link itself is the permission. For a signed-in device it also says whether it's already a member
-- and how many clubs it's in, so the screen can send it home or show "You're in 3 clubs".

create function public.get_invite(token text, from_member uuid default null) returns jsonb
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
    select jsonb_build_object('title', b.title, 'author', b.author) into book from public.books b where b.id = m.reading_book_id;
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

-- ---------------------------------------------------------------- get_invite_members
-- "I'm already a member": the names to pick from. Signed-in devices only.

create function public.get_invite_members(token text) returns table (id uuid, name text, avatar_key text)
language sql stable security definer set search_path = '' as $$
  select m.id, m.name, m.avatar_key
  from public.members m join public.clubs c on c.id = m.club_id
  where c.link_token = token and m.left_at is null and auth.uid() is not null
  order by m.hosting_position nulls last, m.joined_at
$$;

-- ---------------------------------------------------------------- shared: this device's person and next slot

create function public.ensure_my_person() returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  pid uuid := public.my_person_id();
begin
  if auth.uid() is null then raise exception 'not_signed_in'; end if;
  if pid is null then
    insert into public.people default values returning id into pid;
    insert into public.person_devices (person_id, auth_user_id) values (pid, auth.uid());
    insert into public.person_settings (person_id) values (pid);
  end if;
  return pid;
end $$;
revoke all on function public.ensure_my_person() from public, anon, authenticated;

create function public.next_slot(pid uuid) returns int
language sql stable security definer set search_path = '' as $$
  select coalesce(max(ms.sort_order), 0) + 1
  from public.memberships ms join public.members m on m.id = ms.member_id
  where ms.person_id = pid and m.left_at is null
$$;
revoke all on function public.next_slot(uuid) from public, anon, authenticated;

-- ---------------------------------------------------------------- join_club

create function public.join_club(token text, member_name text, member_avatar text default null) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  c public.clubs;
  pid uuid;
  mid uuid;
  slot int;
begin
  if auth.uid() is null then raise exception 'not_signed_in'; end if;
  select * into c from public.clubs where link_token = token;
  if not found then raise exception 'bad_link'; end if;
  if public.my_member_in(c.id) is not null then raise exception 'already_member'; end if;
  if length(trim(coalesce(member_name, ''))) = 0 then raise exception 'name_required'; end if;

  pid := public.ensure_my_person();
  slot := public.next_slot(pid);
  if slot > 3 then raise exception 'too_many_clubs'; end if;

  insert into public.members (club_id, name, avatar_key, hosting_position)
    values (c.id, trim(member_name), nullif(member_avatar, ''),
            coalesce((select max(hosting_position) + 1 from public.members where club_id = c.id and left_at is null), 0))
    returning id into mid;                                   -- the 20-member limit is enforced by trigger
  insert into public.member_devices (member_id, auth_user_id) values (mid, auth.uid());
  insert into public.memberships (person_id, member_id, sort_order) values (pid, mid, slot);

  perform public.log_activity(c.id, mid, trim(member_name) || ' joined');
  return c.id;
end $$;

-- ---------------------------------------------------------------- claim_member
-- "I'm already a member": attach this device to an existing member of the club. Open by design;
-- the Recent changes log makes it visible to everyone.

create function public.claim_member(token text, member uuid) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  c public.clubs;
  who text;
  pid uuid;
  slot int;
begin
  if auth.uid() is null then raise exception 'not_signed_in'; end if;
  select * into c from public.clubs where link_token = token;
  if not found then raise exception 'bad_link'; end if;
  if public.my_member_in(c.id) is not null then raise exception 'already_member'; end if;
  select name into who from public.members where id = member and club_id = c.id and left_at is null;
  if who is null then raise exception 'not_a_member'; end if;

  pid := public.ensure_my_person();
  slot := public.next_slot(pid);
  if slot > 3 then raise exception 'too_many_clubs'; end if;

  insert into public.member_devices (member_id, auth_user_id) values (member, auth.uid()) on conflict do nothing;
  insert into public.memberships (person_id, member_id, sort_order) values (pid, member, slot) on conflict do nothing;

  perform public.log_activity(c.id, member, who || ' joined from a new device');
  return c.id;
end $$;

-- ---------------------------------------------------------------- permissions

revoke all on function public.get_invite(text, uuid), public.get_invite_members(text),
  public.join_club(text, text, text), public.claim_member(text, uuid) from public;
grant execute on function public.get_invite(text, uuid) to anon, authenticated;
grant execute on function public.get_invite_members(text), public.join_club(text, text, text),
  public.claim_member(text, uuid) to authenticated;
