-- Book It: "Add a book" on the shelf can say who hosted it. Same as 0005's add_past_read, plus an
-- optional host, who must be a current member of the club.

drop function public.add_past_read(uuid, text, text, text, date);

create function public.add_past_read(cid uuid, book_title text, book_author text default null,
                                     cover text default null, read_month date default null,
                                     host_member uuid default null) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := public.my_member_in(cid);
  bid uuid;
begin
  if me is null then raise exception 'not_a_member'; end if;
  if length(trim(coalesce(book_title, ''))) = 0 then raise exception 'title_required'; end if;
  if host_member is not null and not exists (select 1 from public.members
       where id = host_member and club_id = cid and left_at is null) then
    raise exception 'not_in_club';
  end if;
  if exists (select 1 from public.past_reads pr join public.books b on b.id = pr.book_id
             where pr.club_id = cid and lower(b.title) = lower(trim(book_title))) then
    raise exception 'already_on_shelf';
  end if;
  bid := public.make_book(book_title, book_author, cover);
  insert into public.past_reads (club_id, book_id, read_on, hosted_by, added_by_hand)
    values (cid, bid, date_trunc('month', read_month)::date, host_member, true);
  perform public.log_activity(cid, me, (select name from public.members where id = me) || ' added ' || trim(book_title) || ' to What we''ve read');
  return bid;
end $$;

revoke all on function public.add_past_read(uuid, text, text, text, date, uuid) from public;
grant execute on function public.add_past_read(uuid, text, text, text, date, uuid) to authenticated;
