-- Book It, milestone 11: push reminders.
-- A device that turns on notifications saves its push subscription here, against its person
-- (reminder settings belong to the person and apply in all their clubs). A daily job on the
-- server sends "a week before" and "the day before" reminders, and logs each one so it never
-- goes out twice. Best effort: the calendar file on Home is the fallback.

create table public.push_subscriptions (
  endpoint   text primary key check (endpoint ~ '^https://' and length(endpoint) <= 1000),
  person_id  uuid not null references public.people on delete cascade,
  p256dh     text not null check (length(p256dh) between 1 and 200),
  auth       text not null check (length(auth) between 1 and 100),
  created_at timestamptz not null default now()
);
create index on public.push_subscriptions (person_id);
alter table public.push_subscriptions enable row level security;
-- Devices see their own person's subscriptions; saving and removing go through the functions below.
create policy "own push read" on public.push_subscriptions for select to authenticated
  using (person_id in (select public.my_person_ids()));
revoke insert, update, delete on public.push_subscriptions from authenticated;

create table public.reminders_sent (               -- written only by the server's reminder job
  meeting_id uuid not null references public.meetings on delete cascade,
  person_id  uuid not null references public.people on delete cascade,
  kind       text not null check (kind in ('week', 'day')),
  sent_at    timestamptz not null default now(),
  primary key (meeting_id, person_id, kind)
);
alter table public.reminders_sent enable row level security;   -- no policies: devices can't read or write it
revoke all on public.reminders_sent from authenticated;

-- Turn on: keep this device's subscription for the person using it. A browser can hand the same
-- endpoint to whoever is signed in on it, so an existing row moves to this person.
create function public.save_push(sub_endpoint text, sub_p256dh text, sub_auth text) returns void
language plpgsql security definer set search_path = '' as $$
declare pid uuid;
begin
  select p into pid from public.my_person_ids() p limit 1;
  if pid is null then raise exception 'not_in_club'; end if;
  insert into public.push_subscriptions (endpoint, person_id, p256dh, auth)
  values (sub_endpoint, pid, sub_p256dh, sub_auth)
  on conflict (endpoint) do update set person_id = excluded.person_id, p256dh = excluded.p256dh,
    auth = excluded.auth, created_at = now();
end $$;

-- Turn off: forget this device's subscription. Knowing the endpoint is proof enough of holding it.
create function public.drop_push(sub_endpoint text) returns void
language sql security definer set search_path = '' as $$
  delete from public.push_subscriptions where endpoint = sub_endpoint;
$$;

revoke all on function public.save_push(text, text, text), public.drop_push(text) from public, anon;
grant execute on function public.save_push(text, text, text), public.drop_push(text) to authenticated;
