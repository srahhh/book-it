-- Book It: the hosting order can change even while someone is down to host.
-- Same as 0011's set_hosting_order, plus: given the upcoming meeting (mid), whoever is now first hosts it.
-- The app passes the meeting it was showing, so an order started before someone else booked the next
-- meeting can't hand that new meeting to the wrong person. Without mid, only the order changes.

drop function public.set_hosting_order(uuid, uuid[]);

create function public.set_hosting_order(cid uuid, ids uuid[], mid uuid default null) returns void
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := public.my_member_in(cid);
  mt public.meetings;
  note text := '';
begin
  if me is null then raise exception 'not_a_member'; end if;
  if array_length(ids, 1) is distinct from (select count(*)::int from public.members where club_id = cid and left_at is null)
     or exists (select 1 from unnest(ids) i where not exists (
       select 1 from public.members where id = i and club_id = cid and left_at is null))
     or (select count(distinct i) from unnest(ids) i) <> array_length(ids, 1) then
    raise exception 'members_changed';
  end if;
  if mid is not null then
    select * into mt from public.meetings where id = mid and club_id = cid and status = 'upcoming' for update;
    if not found then raise exception 'meeting_changed'; end if;
    if mt.host_member_id is distinct from ids[1] then
      update public.meetings set host_member_id = ids[1] where id = mid;
      note := '. ' || (select name from public.members where id = ids[1]) || ' now hosts '
        || to_char(mt.starts_at at time zone (select timezone from public.clubs where id = cid), 'Dy Mon FMDD');
    end if;
  end if;
  update public.members m set hosting_position = o.n - 1
    from unnest(ids) with ordinality as o(i, n) where m.id = o.i;
  perform public.log_activity(cid, me, (select name from public.members where id = me) || ' changed the hosting order' || note);
end $$;

revoke all on function public.set_hosting_order(uuid, uuid[], uuid) from public;
grant execute on function public.set_hosting_order(uuid, uuid[], uuid) to authenticated;
