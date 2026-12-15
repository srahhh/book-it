-- Book It: let the one-time history import (scripts/import-history.mjs, run with the secret key,
-- role service_role) write a club's past: members who haven't joined yet, books, past meetings,
-- each month's options and winner, and the shelf. Adds to 0014's read access; still no deletes.

grant select, insert, update on public.members  to service_role;  -- update: fix a member's name
grant select, insert, update on public.meetings to service_role;  -- update: host / current read
grant select, insert         on public.books, public.options, public.counts, public.past_reads to service_role;
