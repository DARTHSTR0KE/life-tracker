-- Phase 11, "Start fresh" (docs/FEATURE-ROUND-2.md § 9). Additions only: one table, one function
-- and one more trigger. Until someone starts fresh nothing here refuses anything, and an older app
-- keeps syncing afterwards too: only what it still has from before is not taken any more.

-- Per table: since when it is fresh. Rows created before that are never taken again.
create table public.fresh_starts (
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  table_name text not null,
  since timestamptz not null,
  primary key (user_id, table_name)
);
alter table public.fresh_starts enable row level security;
create policy "own rows" on public.fresh_starts for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
revoke all on public.fresh_starts from anon;
grant select, insert, update on public.fresh_starts to authenticated;
-- The other devices hear about it straight away.
alter publication supabase_realtime add table public.fresh_starts;

-- The lock: a push that is under way while he starts fresh waits, and is then judged by the new date.
create or replace function public.lt_refuse_old()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  fresh timestamptz;
begin
  perform pg_advisory_xact_lock_shared(hashtextextended('lt_fresh:' || new.user_id::text, 0));
  select f.since into fresh from public.fresh_starts f
    where f.user_id = new.user_id and f.table_name = tg_table_name;
  if new.created_at < fresh then
    return null; -- from before the fresh start: ignored, never an error
  end if;
  return new;
end;
$$;

do $$
declare
  t text;
begin
  foreach t in array array[
    'profiles', 'habit_days', 'tasks', 'task_steps', 'brain_dump', 'focus_sessions', 'books',
    'reading_logs', 'games', 'game_sessions', 'ledger', 'inventory', 'rewards', 'redemptions',
    'achievements', 'partner_notes', 'special_days', 'plans', 'secrets'
  ] loop
    execute format('create trigger lt_a_refuse_old before insert or update on public.%I
      for each row execute function public.lt_refuse_old()', t);
    -- Own rows only, by the policy each table already has. The app itself never deletes a row
    -- (it marks it); only lt_start_fresh does.
    execute format('grant delete on public.%I to authenticated', t);
  end loop;
end;
$$;

-- Clears everything he did, all at once or not at all. `also`: what he chose to clear too
-- ('settings', 'special', 'shelf', 'treats'). The same as src/data/sync/fresh.ts.
-- Runs with his own rights, so the row policies hold here as well.
create or replace function public.lt_start_fresh(also text[] default '{}')
returns table (table_name text, since timestamptz)
language plpgsql
security invoker
set search_path = ''
as $$
declare
  me uuid := auth.uid();
  at timestamptz;
  t text;
  gone text[] := array['habit_days', 'tasks', 'task_steps', 'brain_dump', 'focus_sessions', 'reading_logs',
    'game_sessions', 'ledger', 'inventory', 'redemptions', 'achievements', 'plans', 'secrets'];
begin
  if me is null then
    raise exception 'Not signed in';
  end if;
  if not (also <@ array['settings', 'special', 'shelf', 'treats']) then
    raise exception 'Unknown choice';
  end if;
  perform pg_advisory_xact_lock(hashtextextended('lt_fresh:' || me::text, 0));
  -- Whole milliseconds: that is all a device can write.
  at := date_trunc('milliseconds', clock_timestamp());

  if 'special' = any (also) then gone := gone || array['special_days', 'partner_notes']; end if;
  if 'shelf' = any (also) then gone := gone || array['books', 'games']; end if;
  if 'treats' = any (also) then gone := gone || array['rewards']; end if;
  foreach t in array gone loop
    execute format('delete from public.%I where user_id = $1', t) using me;
  end loop;

  -- What stays but starts again counts as made now, so its old progress can't come back.
  foreach t in array gone || array['books', 'games'] || case when 'settings' = any (also) then array['profiles'] else array[]::text[] end loop
    insert into public.fresh_starts as f (user_id, table_name, since) values (me, t, at)
      on conflict on constraint fresh_starts_pkey do update set since = excluded.since;
  end loop;
  update public.books b set status = 'want', current_page = 0, started_at = null, finished_at = null,
    created_at = at, updated_at = greatest(at, b.updated_at) where b.user_id = me;
  update public.games g set status = 'backlog', hours_logged = 0, finished_at = null,
    created_at = at, updated_at = greatest(at, g.updated_at) where g.user_id = me;
  insert into public.inventory (id, user_id, freezes_held, freeze_slots, created_at, updated_at) values (me, me, 0, 2, at, at);

  if 'settings' = any (also) then
    -- Back to how it came. The look stays: it is what he sees while he does this.
    update public.profiles p set settings = jsonb_strip_nulls(jsonb_build_object('theme', p.settings -> 'theme')),
      created_at = at, updated_at = greatest(at, p.updated_at + interval '1 millisecond') where p.user_id = me;
  else
    -- What points at a task or an evening that is gone.
    update public.profiles p set settings = p.settings || '{"nowPin": null, "focusPaused": null, "goodnightDay": null, "liveEnded": null}'::jsonb,
      updated_at = greatest(at, p.updated_at + interval '1 millisecond') where p.user_id = me;
  end if;

  return query select f.table_name, f.since from public.fresh_starts f where f.user_id = me;
end;
$$;
revoke all on function public.lt_start_fresh(text[]) from public, anon;
grant execute on function public.lt_start_fresh(text[]) to authenticated;
