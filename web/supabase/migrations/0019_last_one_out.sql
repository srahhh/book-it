-- Book It: the last person in a club can leave, which deletes the club.
-- Deleting the club takes its members, meetings, votes, bring lists, shelf, notes, stickers, favorites
-- and Recent changes with it (they all cascade from clubs). Your person, settings and other clubs stay,
-- as does the shared list of books.
-- It only happens when the app says so (delete_club, after showing the warning) and nobody else is in
-- the club: names that haven't been claimed by a device yet count as people too.

drop function public.leave_club(uuid);

create function public.leave_club(cid uuid, delete_club boolean default false) returns void
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := public.my_member_in(cid);
  n int;
begin
  if me is null then raise exception 'not_a_member'; end if;
  perform 1 from public.clubs where id = cid for update;   -- nobody can join or leave until this is done
  select count(*) into n from public.members where club_id = cid and left_at is null;
  if n < 2 and not delete_club then raise exception 'last_member'; end if;
  if n > 1 and delete_club then raise exception 'not_last_member'; end if;
  if n > 1 then
    perform public.log_activity(cid, me, (select name from public.members where id = me) || ' left the club');
  end if;
  perform public.drop_member(me);                          -- also moves your other clubs up
  if delete_club then delete from public.clubs where id = cid; end if;
end $$;

revoke all on function public.leave_club(uuid, boolean) from public, anon;
grant execute on function public.leave_club(uuid, boolean) to authenticated;
