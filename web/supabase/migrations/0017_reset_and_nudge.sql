-- Book It: undo an official pick, and the "while you're all together" nudge.

-- ---------------------------------------------------------------- reset_count
-- "Reset official pick" on the It's official screen: back to before the count. Ballots stay, so people
-- can change their ranking, options can be added or removed again, and the count can be run again.
-- Only while the meeting the vote belongs to is still upcoming (once the next one is booked, the pick
-- has moved on to it). The row is cleared rather than deleted, so everyone watching follows along.

create function public.reset_count(mid uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare
  cid uuid := (select club_id from public.meetings where id = mid);
  me uuid := public.my_member_in(cid);
  c public.counts;
begin
  if me is null then raise exception 'not_a_member'; end if;
  if (select status from public.meetings where id = mid) <> 'upcoming' then raise exception 'meeting_over'; end if;
  select * into c from public.counts where meeting_id = mid for update;
  if not found or c.counted_at is null then return; end if;
  update public.counts
     set rounds = '[]', winner_book_id = null, shown = 0, counted_at = null, counted_by = null, confirmed_at = null
   where meeting_id = mid;
  perform public.log_activity(cid, me, (select name from public.members where id = me)
    || case when c.confirmed_at is not null
            then ' reset ' || coalesce((select title from public.books where id = c.winner_book_id), 'the pick') || ' as the official pick'
            else ' reset the count' end);
end $$;

revoke all on function public.reset_count(uuid) from public;
grant execute on function public.reset_count(uuid) to authenticated;

-- ---------------------------------------------------------------- the in-meeting nudge
-- An hour into a meeting, if the next date isn't booked or the next book isn't official yet, people
-- there get one notification. Logged like the other reminders so it's never sent twice.

alter table public.reminders_sent drop constraint reminders_sent_kind_check;
alter table public.reminders_sent add constraint reminders_sent_kind_check check (kind in ('week', 'day', 'live'));
