-- Book It, milestone 7: the bring list.
-- Run after 0001–0008 (Supabase → SQL Editor).
--
-- Claims are written straight to the claims table (one per member per meeting; you can only write your
-- own, from 0001). This adds the host's dietary summary: counts with no names, for the people coming.

-- ---------------------------------------------------------------- dietary_summary
-- For each dietary need, how many of the people who said they're in have it. Only counts come out;
-- dietary settings themselves stay private to each person.

create function public.dietary_summary(mid uuid)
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
    select d.need, count(distinct ms.person_id)::int, n
      from public.rsvps r
      join public.members m on m.id = r.member_id and m.left_at is null
      join public.memberships ms on ms.member_id = m.id
      join public.person_settings ps on ps.person_id = ms.person_id
      cross join lateral unnest(ps.dietary) as d(need)
     where r.meeting_id = mid and r.answer = 'in'
       and d.need in ('Vegetarian', 'Vegan', 'Gluten-free', 'No dairy', 'No nuts', 'No alcohol')
     group by d.need
    union all
    select null, 0, n;   -- always one row, so the page knows how many are coming
end $$;
grant execute on function public.dietary_summary(uuid) to authenticated;
