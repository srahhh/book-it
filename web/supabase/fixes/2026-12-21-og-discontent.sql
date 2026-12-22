-- One-off fix for OG Book Club: Discontent (made official Dec 18) is January's book, not a book already read.
-- It landed on the shelf as read, which stopped January's meeting from picking it up.
-- Run once in Supabase → SQL Editor. Safe to run twice. The last query shows the result.

begin;

-- 1. A made-up "done" meeting in the future reading Discontent (from importing the sheet before
--    January happened): take its book off and set it aside.
update public.meetings m set reading_book_id = null, status = 'cancelled'
  from public.clubs c, public.books b
 where c.name = 'OG Book Club' and m.club_id = c.id and b.title ilike 'Discontent'
   and m.reading_book_id = b.id and m.status = 'done' and m.starts_at > now();

-- 2. Off the shelf until January's meeting is over (it goes back on by itself then).
delete from public.past_reads pr
 using public.clubs c, public.books b
 where c.name = 'OG Book Club' and pr.club_id = c.id and b.title ilike 'Discontent' and pr.book_id = b.id;

-- 3. January's meeting reads it.
update public.meetings m set reading_book_id = b.id, decide_together = false
  from public.clubs c, public.books b
 where c.name = 'OG Book Club' and m.club_id = c.id and b.title ilike 'Discontent'
   and m.status = 'upcoming' and m.reading_book_id is null;

commit;

select m.starts_at, m.status, b.title as reading
  from public.meetings m join public.clubs c on c.id = m.club_id left join public.books b on b.id = m.reading_book_id
 where c.name = 'OG Book Club' and m.starts_at > now() - interval '45 days'
 order by m.starts_at;
