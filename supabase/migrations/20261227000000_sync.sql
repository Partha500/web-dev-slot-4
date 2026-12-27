-- Revision dates and active days, so that every device of a player shows the same.
--
-- This is private: when someone forgot a level is nobody else's business. Only
-- the server reads and writes it, for the player who is signed in.

create table public.reviews (
  user_id uuid not null references public.profiles on delete cascade,
  level_slug text not null check (length(level_slug) <= 60),
  step smallint not null check (step between 0 and 5),
  due date not null,
  -- When the player's device changed it, in milliseconds since 1970.
  changed_at bigint not null check (changed_at >= 0),
  primary key (user_id, level_slug)
);

-- Every run counts here, not only wins. public.activity is separate: it is
-- public, and the daily limit depends on it.
create table public.practice_days (
  user_id uuid not null references public.profiles on delete cascade,
  day date not null,
  runs int not null check (runs between 0 and 10000),
  primary key (user_id, day)
);

-- Merges what a device knows with what is saved, and answers with everything.
-- Sending the same thing twice, or in another order, changes nothing.
create function public.sync_progress(p_user uuid, p_reviews jsonb, p_days jsonb)
returns jsonb language plpgsql security definer set search_path = ''
as $$
declare
  -- A device with a wrong clock must not win forever.
  latest bigint := (extract(epoch from now()) * 1000)::bigint;
begin
  insert into public.reviews as r (user_id, level_slug, step, due, changed_at)
  select p_user, key, (value ->> 'step')::smallint, (value ->> 'due')::date, least((value ->> 'at')::bigint, latest)
  from jsonb_each(p_reviews)
  on conflict (user_id, level_slug) do update
  set step = excluded.step, due = excluded.due, changed_at = excluded.changed_at
  where (excluded.changed_at, excluded.step) > (r.changed_at, r.step);

  insert into public.practice_days as d (user_id, day, runs)
  select p_user, key::date, value::int from jsonb_each_text(p_days)
  on conflict (user_id, day) do update set runs = excluded.runs
  where excluded.runs > d.runs;

  return jsonb_build_object(
    'reviews', (
      select coalesce(jsonb_object_agg(level_slug, jsonb_build_object('step', step, 'due', due, 'at', changed_at)), '{}')
      from public.reviews where user_id = p_user
    ),
    'days', (
      select coalesce(jsonb_object_agg(day, runs), '{}')
      from (select day, runs from public.practice_days where user_id = p_user order by day desc limit 400) d
    )
  );
end $$;

alter table public.reviews enable row level security;
alter table public.practice_days enable row level security;
revoke all on public.reviews, public.practice_days from anon, authenticated;
revoke execute on function public.sync_progress(uuid, jsonb, jsonb) from public, anon, authenticated;
grant all on public.reviews, public.practice_days to service_role;
grant execute on function public.sync_progress(uuid, jsonb, jsonb) to service_role;
