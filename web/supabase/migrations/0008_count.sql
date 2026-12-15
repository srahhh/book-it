-- Book It, milestone 6: the count.
-- Run after 0001–0007 (Supabase → SQL Editor).
--
-- The count runs here, in the database, so ballots stay sealed: nobody (not even the app's server)
-- reads anyone else's ranking. What comes out is only the vote totals for each round.

alter table public.counts
  add column shown      int not null default 0,          -- the round everyone is looking at
  add column counted_at timestamptz,
  add column counted_by uuid references public.members on delete set null;

-- ---------------------------------------------------------------- tally (internal)
-- Instant runoff. Each ballot counts for its highest-ranked option still in; more than half wins.
-- Otherwise the option with the fewest votes is out. A tie for last looks back through earlier rounds,
-- most recent first; if they were tied in all of them (or it's round 1), one is drawn at random,
-- seeded from the ballots so counting the same ballots again gives the same result.
-- Rounds: [{ n: {option: votes}, total, live: [options], out, win, tie: {books, votes, how, round} }]

create function public.tally(mid uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  opts uuid[] := array(select id from public.options where meeting_id = mid order by position, created_at);
  nopts int := coalesce(array_length(opts, 1), 0);
  b uuid[];                 -- ballots, one row each, every option ranked (n × nopts)
  nb int;
  seed text;
  live uuid[] := opts;
  votes int[];
  rounds jsonb := '[]';
  n jsonb; total int; hi int; won boolean; lo uuid; tie jsonb;
  m int; tied uuid[]; alltied uuid[]; fewer uuid[]; decided int; k int; least_then int;
  i int; j int; p int;
begin
  -- Normalise each ballot to the current shortlist: options it ranked keep their order, options added
  -- since go to the bottom in shortlist order, removed ones drop out.
  select array_agg(r order by member_id), string_agg(array_to_string(r, ','), ';' order by member_id)
    into b, seed
  from (
    select bl.member_id,
           array(select e from unnest(bl.ranking) with ordinality u(e, o) where e = any(opts) order by o)
        || array(select y from unnest(opts) with ordinality v(y, o) where not (y = any(bl.ranking)) order by o) as r
    from public.ballots bl where bl.meeting_id = mid
  ) s;
  nb := coalesce(array_length(b, 1), 0);
  if nopts < 2 then raise exception 'need_two_options'; end if;
  if nb = 0 then raise exception 'no_ballots'; end if;

  loop
    votes := array_fill(0, array[array_length(live, 1)]);
    for i in 1..nb loop
      for j in 1..nopts loop
        p := array_position(live, b[i][j]);
        if p is not null then votes[p] := votes[p] + 1; exit; end if;
      end loop;
    end loop;

    total := 0; hi := 1; n := '{}';
    for i in 1..array_length(live, 1) loop
      total := total + votes[i];
      if votes[i] > votes[hi] then hi := i; end if;
      n := n || jsonb_build_object(live[i]::text, votes[i]);
    end loop;
    won := votes[hi] * 2 > total or array_length(live, 1) = 1;
    lo := null; tie := null;

    if not won then
      m := (select min(v) from unnest(votes) v);
      tied := array(select live[g] from generate_subscripts(live, 1) g where votes[g] = m order by g);
      if array_length(tied, 1) > 1 then
        alltied := tied; decided := 0;
        for k in reverse jsonb_array_length(rounds) - 1 .. 0 loop
          exit when array_length(tied, 1) = 1;
          least_then := (select min(coalesce((rounds -> k -> 'n' ->> t::text)::int, 0)) from unnest(tied) t);
          fewer := array(select t from unnest(tied) with ordinality u(t, o)
                         where coalesce((rounds -> k -> 'n' ->> t::text)::int, 0) = least_then order by o);
          if array_length(fewer, 1) < array_length(tied, 1) then tied := fewer; decided := k + 1; end if;
        end loop;
        if array_length(tied, 1) > 1 then
          lo := tied[1 + (('x' || substr(md5(seed || '#' || jsonb_array_length(rounds)), 1, 8))::bit(32)::bigint % array_length(tied, 1))::int];
        else
          lo := tied[1];
        end if;
        tie := jsonb_build_object('books', to_jsonb(alltied), 'votes', m,
                                  'how', case when array_length(tied, 1) > 1 then 'draw' else 'back' end, 'round', decided);
      else
        lo := tied[1];
      end if;
    end if;

    rounds := rounds || jsonb_build_array(jsonb_build_object(
      'n', n, 'total', total, 'live', to_jsonb(live),
      'out', lo, 'win', case when won then live[hi] end, 'tie', tie));
    exit when won;
    live := array_remove(live, lo);
  end loop;
  return rounds;
end $$;
revoke all on function public.tally(uuid) from public, anon, authenticated;

-- ---------------------------------------------------------------- run_count
-- Count the ballots now in, and show round 1 to everyone watching. Running it again starts over.

create function public.run_count(mid uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare
  cid uuid := (select club_id from public.meetings where id = mid);
  me uuid := public.my_member_in(cid);
  r jsonb;
  win uuid;
  fresh boolean;
begin
  if me is null then raise exception 'not_a_member'; end if;
  if (select status from public.meetings where id = mid) <> 'upcoming' then raise exception 'meeting_over'; end if;
  if exists (select 1 from public.counts where meeting_id = mid and confirmed_at is not null) then raise exception 'count_confirmed'; end if;
  r := public.tally(mid);
  win := (r -> -1 ->> 'win')::uuid;
  fresh := not exists (select 1 from public.counts where meeting_id = mid and counted_at is not null);
  insert into public.counts (meeting_id, rounds, winner_book_id, shown, counted_at, counted_by)
    values (mid, r, (select book_id from public.options where id = win), 0, now(), me)
    on conflict (meeting_id) do update
      set rounds = excluded.rounds, winner_book_id = excluded.winner_book_id, shown = 0,
          counted_at = excluded.counted_at, counted_by = excluded.counted_by;
  perform public.log_activity(cid, me, (select name from public.members where id = me)
    || case when fresh then ' started the count' else ' started the count over' end);
end $$;

-- ---------------------------------------------------------------- show_round
-- Step everyone watching to a round (0-based).

create function public.show_round(mid uuid, round int) returns void
language plpgsql security definer set search_path = '' as $$
declare
  cid uuid := (select club_id from public.meetings where id = mid);
begin
  if public.my_member_in(cid) is null then raise exception 'not_a_member'; end if;
  update public.counts
     set shown = greatest(0, least(round, jsonb_array_length(rounds) - 1))
   where meeting_id = mid and confirmed_at is null;
end $$;

-- ---------------------------------------------------------------- confirm_count
-- Make it official: the winner is the next book. It becomes the book of the next meeting booked.

create function public.confirm_count(mid uuid) returns void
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
  perform public.log_activity(cid, me, (select name from public.members where id = me) || ' made '
    || (select title from public.books where id = c.winner_book_id) || ' official');
end $$;

-- ---------------------------------------------------------------- once official, the shortlist is settled

create function public.no_changes_after_count() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if exists (select 1 from public.counts where meeting_id = new.meeting_id and confirmed_at is not null) then
    raise exception 'count_confirmed';
  end if;
  return new;
end $$;
create trigger options_after_count before insert on public.options
  for each row execute function public.no_changes_after_count();
create trigger ballots_after_count before insert or update on public.ballots
  for each row execute function public.no_changes_after_count();

-- ---------------------------------------------------------------- book_meeting: carry the winner over
-- Same as before, plus: the new meeting's book is the last official count's winner, if it isn't read yet.

create or replace function public.book_meeting(
  cid uuid,
  meeting_date date,
  meeting_time time default '18:00',
  host uuid default null,
  meeting_place text default ''
) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := public.my_member_in(cid);
  tz text;
  prev public.meetings;
  mid uuid;
  host_name text;
  picked uuid;
begin
  if me is null then raise exception 'not_a_member'; end if;
  if meeting_date is null then raise exception 'date_required'; end if;
  if host is not null and not exists (select 1 from public.members where id = host and club_id = cid and left_at is null) then
    raise exception 'host_not_in_club';
  end if;
  select timezone into tz from public.clubs where id = cid;

  select * into prev from public.meetings where club_id = cid and status = 'upcoming' for update;
  if found then
    update public.meetings set status = 'done' where id = prev.id;
    if prev.reading_book_id is not null then
      insert into public.past_reads (club_id, book_id, meeting_id, hosted_by, read_on)
        values (cid, prev.reading_book_id, prev.id, prev.host_member_id, (prev.starts_at at time zone tz)::date)
        on conflict (club_id, book_id) do nothing;
    end if;
  end if;

  -- The most recent official pick, unless it's already been read or is some meeting's book.
  select c.winner_book_id into picked
    from public.counts c join public.meetings m on m.id = c.meeting_id
   where m.club_id = cid and c.confirmed_at is not null and c.winner_book_id is not null
     and not exists (select 1 from public.meetings m2 where m2.club_id = cid and m2.reading_book_id = c.winner_book_id)
     and not exists (select 1 from public.past_reads pr where pr.club_id = cid and pr.book_id = c.winner_book_id)
   order by c.confirmed_at desc limit 1;

  insert into public.meetings (club_id, starts_at, place, host_member_id, reading_book_id)
    values (cid, (meeting_date + coalesce(meeting_time, '18:00'::time)) at time zone tz, coalesce(meeting_place, ''), coalesce(host, me), picked)
    returning id into mid;

  select name into host_name from public.members where id = coalesce(host, me);
  perform public.log_activity(cid, me, (select name from public.members where id = me) || ' booked '
    || to_char(meeting_date, 'Dy Mon FMDD') || ', hosted by ' || host_name);
  return mid;
end $$;

grant execute on function public.run_count(uuid) to authenticated;
grant execute on function public.show_round(uuid, int) to authenticated;
grant execute on function public.confirm_count(uuid) to authenticated;
