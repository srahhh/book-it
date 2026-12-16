-- Count dietary needs per member, not per device-person. A member who uses the app on two devices
-- has two people (each with their own settings) on one member, and was counted twice.
-- A member counts once for a need if any of their devices has it.

create or replace function public.dietary_summary(mid uuid)
returns table (need text, people int, coming int)
language plpgsql stable security definer set search_path = '' as $$
declare
  cid uuid := (select club_id from public.meetings where id = mid);
  n int;
begin
  if public.my_member_in(cid) is null then raise exception 'not_a_member'; end if;
  select count(*) into n
    from public.rsvps r join public.members m on m.id = r.member_id
   where r.meeting_id = mid and r.answer = 'in' and m.left_at is null;
  return query
    select d.need, count(distinct m.id)::int, n
      from public.rsvps r
      join public.members m on m.id = r.member_id and m.left_at is null
      join public.memberships ms on ms.member_id = m.id
      join public.person_settings ps on ps.person_id = ms.person_id
      cross join lateral unnest(ps.dietary) as d(need)
     where r.meeting_id = mid and r.answer = 'in'
       and d.need in ('Vegetarian', 'Vegan', 'Gluten-free', 'No dairy', 'No nuts', 'No alcohol')
     group by d.need
    union all
    select null, 0, n;
end $$;
