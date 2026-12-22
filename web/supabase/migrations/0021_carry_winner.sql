-- Carry an official pick to the next meeting even when that meeting was booked first.
-- book_meeting (0008) only picks up a winner that was official before the next meeting was booked.
-- If the club booked the next meeting at the table and made the count official afterwards, the
-- new meeting kept "Book to be decided". Now making it official also sets the book on a later
-- upcoming meeting that has none yet, and the backfill at the bottom fixes clubs already caught by it.

create or replace function public.confirm_count(mid uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare
  cid uuid := (select club_id from public.meetings where id = mid);
  me uuid := public.my_member_in(cid);
  c public.counts;
begin
  if me is null then raise exception 'not_a_member'; end if;
  select * into c from public.counts where meeting_id = mid for update;
  if not found or c.counted_at is null then raise exception 'not_counted'; end if;
  if c.confirmed_at is not null then return; end if;
  if c.shown < jsonb_array_length(c.rounds) - 1 then raise exception 'count_not_finished'; end if;
  update public.counts set confirmed_at = now() where meeting_id = mid;

  -- The next meeting is already booked: it reads the winner, if it has no book yet.
  update public.meetings nx set reading_book_id = c.winner_book_id, decide_together = false
   where nx.club_id = cid and nx.status = 'upcoming' and nx.id <> mid and nx.reading_book_id is null
     and c.winner_book_id is not null
     and nx.starts_at > (select starts_at from public.meetings where id = mid)
     and not exists (select 1 from public.past_reads pr where pr.club_id = cid and pr.book_id = c.winner_book_id);

  perform public.log_activity(cid, me, (select name from public.members where id = me) || ' made '
    || (select title from public.books where id = c.winner_book_id) || ' official');
end $$;

-- Backfill: an upcoming meeting with no book gets the latest official winner from an earlier
-- meeting, unless that book is already some meeting's book or on the shelf.
update public.meetings nx set reading_book_id = w.winner_book_id, decide_together = false
  from (
    select distinct on (m.club_id) m.club_id, m.starts_at, c.winner_book_id
      from public.counts c join public.meetings m on m.id = c.meeting_id
     where c.confirmed_at is not null and c.winner_book_id is not null
     order by m.club_id, c.confirmed_at desc
  ) w
 where nx.club_id = w.club_id and nx.status = 'upcoming' and nx.reading_book_id is null
   and nx.starts_at > w.starts_at
   and not exists (select 1 from public.meetings m2 where m2.club_id = w.club_id and m2.reading_book_id = w.winner_book_id)
   and not exists (select 1 from public.past_reads pr where pr.club_id = w.club_id and pr.book_id = w.winner_book_id);
