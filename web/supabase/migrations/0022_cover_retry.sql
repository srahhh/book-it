-- Books saved without a cover get looked up again by the server (lib/covers.ts), at most once a week each.
alter table public.books add column if not exists cover_checked_at timestamptz;
grant update (cover_url, cover_checked_at) on public.books to service_role;
