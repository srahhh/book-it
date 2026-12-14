-- Book It: table privileges for signed-in devices.
-- Newer Supabase projects don't grant table access to the `authenticated` role automatically.
-- These grants only open the door; the row level security policies in 0001 still decide which rows
-- each device can see or change (a table with no matching policy stays closed).
-- The `anon` role (no session at all) gets nothing.

grant usage on schema public to authenticated;
grant select, insert, update, delete on all tables in schema public to authenticated;

-- tables added by later migrations get the same, so RLS stays the only gate
alter default privileges in schema public grant select, insert, update, delete on tables to authenticated;
