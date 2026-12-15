-- Book It: let the server's reminder job (the secret key, role service_role) read what it needs.
-- Newer Supabase projects don't grant table access to service_role automatically. Only the daily
-- reminder job uses this role; it bypasses row level security, so these grants are kept to the
-- minimum: read the meeting, its club, people and RSVPs; drop dead subscriptions; log what was sent.

grant usage on schema public to service_role;
grant select on public.meetings, public.clubs, public.members, public.books, public.memberships,
  public.rsvps, public.person_settings to service_role;
grant select, delete on public.push_subscriptions to service_role;
grant select, insert on public.reminders_sent to service_role;
