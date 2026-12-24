-- Phase 8, the final look. Additions only: an older app that doesn't know these columns keeps
-- syncing (it never sends them, or sends back what it was given).

-- The route on Today and "Plan the day": a day and a time ('HH:MM', India time) for a task.
alter table public.tasks add column plan_day date;
alter table public.tasks add column plan_time text;

-- A movie night watched apart (two rooms) instead of together.
alter table public.special_days add column apart boolean not null default false;

-- A push can mix rows with and without `apart`; the missing ones arrive as null. Fill them in so
-- one old row never fails the whole push.
create or replace function public.lt_special_days_defaults()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.apart := coalesce(new.apart, false);
  return new;
end;
$$;
create trigger lt_defaults before insert or update on public.special_days
  for each row execute function public.lt_special_days_defaults();

-- "Ideas for a day" live with the partner notes.
alter table public.partner_notes drop constraint partner_notes_category_check;
alter table public.partner_notes add constraint partner_notes_category_check
  check (category in ('likes', 'loves', 'enjoys', 'gifts', 'notes', 'ideas'));

-- The little secrets you have found. Same rules as achievements: once per account, never changed.
create table public.secrets (
  id uuid primary key,
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  code text not null,
  found_at timestamptz not null,
  created_at timestamptz not null, updated_at timestamptz not null, deleted_at timestamptz,
  server_at timestamptz not null default clock_timestamp(),
  unique (user_id, code)
);

create or replace function public.lt_secret_insert_ignore()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if exists (select 1 from public.secrets s where s.user_id = new.user_id and s.code = new.code) then
    return null;
  end if;
  new.server_at := clock_timestamp();
  return new;
end;
$$;

alter table public.secrets enable row level security;
create policy "own rows" on public.secrets for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
revoke all on public.secrets from anon;
grant select, insert, update on public.secrets to authenticated;
create index secrets_user_server_at on public.secrets (user_id, server_at);
create trigger lt_secrets_insert before insert on public.secrets
  for each row execute function public.lt_secret_insert_ignore();
create trigger lt_secrets_update before update on public.secrets
  for each row execute function public.lt_insert_only();
alter publication supabase_realtime add table public.secrets;
