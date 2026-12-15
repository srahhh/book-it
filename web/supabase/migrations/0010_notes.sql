-- Book It, milestone 8: notes and stickers.
-- Run after 0001–0009 (Supabase → SQL Editor).
--
-- Notes and stickers are written straight to their tables (permissions from 0001). This tightens the
-- sticker rule and turns on live updates.

-- ---------------------------------------------------------------- stickers: as yourself in that club
-- 0001 let you add a sticker as any of your memberships; it has to be your membership in the note's club.

drop policy "own sticker on" on public.note_reactions;
create policy "own sticker on" on public.note_reactions for insert to authenticated with check (
  member_id in (select public.my_member_ids())
  and (select club_id from public.members where id = member_id) = (select club_id from public.notes where id = note_id)
);

-- Notes only for books the club has: the one being read now, or one on the shelf.
create function public.note_book_in_club() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if not exists (select 1 from public.meetings where club_id = new.club_id and reading_book_id = new.book_id)
     and not exists (select 1 from public.past_reads where club_id = new.club_id and book_id = new.book_id) then
    raise exception 'book_not_in_club';
  end if;
  return new;
end $$;
create trigger notes_book_in_club before insert on public.notes
  for each row execute function public.note_book_in_club();

-- ---------------------------------------------------------------- live updates
alter publication supabase_realtime add table public.notes, public.note_reactions;
-- Deletes carry the whole old row, so a removed sticker or note reaches everyone watching.
alter table public.note_reactions replica identity full;
alter table public.notes replica identity full;
