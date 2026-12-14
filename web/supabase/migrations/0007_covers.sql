-- Book It: covers from Apple Books and Goodreads as well as Open Library.
-- Run after 0001–0006 (Supabase → SQL Editor).

-- ---------------------------------------------------------------- safe_cover (internal)
-- Only cover images from the three book catalogues the server looks up are kept,
-- so a member can't point a cover at any address on the web.

create function public.safe_cover(cover text) returns text
language sql immutable set search_path = '' as $$
  select case when length(cover) <= 400 and (
       cover ~ '^https://covers\.openlibrary\.org/b/id/[0-9]+-[SML]\.jpg$'
    or cover ~ '^https://is[0-9]-ssl\.mzstatic\.com/image/thumb/[A-Za-z0-9/._-]+\.(jpg|png)$'
    or cover ~ '^https://(m\.media-amazon\.com|images-na\.ssl-images-amazon\.com|i\.gr-assets\.com)/images/S/compressed\.photo\.goodreads\.com/[A-Za-z0-9/._-]+\.(jpg|jpeg|png)$'
  ) then cover end
$$;
revoke all on function public.safe_cover(text) from public, anon, authenticated;

-- ---------------------------------------------------------------- make_book, make_book_full: use it

create or replace function public.make_book(book_title text, book_author text, cover text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  bid uuid;
begin
  insert into public.books (title, author, cover_url)
    values (trim(book_title), nullif(trim(coalesce(book_author, '')), ''), public.safe_cover(cover))
    returning id into bid;
  return bid;
end $$;
revoke all on function public.make_book(text, text, text) from public, anon, authenticated;

create or replace function public.make_book_full(book_title text, book_author text, cover text, book_pages int,
                                                 book_genre text, book_description text, source text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  bid uuid;
begin
  insert into public.books (title, author, cover_url, pages, genre, description, source_url)
    values (trim(book_title), nullif(trim(coalesce(book_author, '')), ''),
            public.safe_cover(cover),
            case when book_pages between 1 and 10000 then book_pages end,
            nullif(left(trim(coalesce(book_genre, '')), 40), ''),
            nullif(left(trim(coalesce(book_description, '')), 2000), ''),
            case when source ~ '^https://[^\s]+$' and length(source) <= 500 then source end)
    returning id into bid;
  return bid;
end $$;
revoke all on function public.make_book_full(text, text, text, int, text, text, text) from public, anon, authenticated;
