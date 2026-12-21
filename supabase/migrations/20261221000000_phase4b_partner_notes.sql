-- Phase 4b: notes about your partner (likes, loves, enjoys, gift ideas, free notes).
-- Same shape and sync rules as the Phase 2 tables: own rows only (RLS), last write wins by
-- updated_at, server_at stamped by the server for pulls, soft deletes, realtime.

create table public.partner_notes (
  id uuid primary key,
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  category text not null check (category in ('likes', 'loves', 'enjoys', 'gifts', 'notes')),
  text text not null,
  created_at timestamptz not null, updated_at timestamptz not null, deleted_at timestamptz,
  server_at timestamptz not null default clock_timestamp()
);

alter table public.partner_notes enable row level security;
create policy "own rows" on public.partner_notes for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
revoke all on public.partner_notes from anon;
grant select, insert, update on public.partner_notes to authenticated;
create index partner_notes_user_server_at on public.partner_notes (user_id, server_at);
create trigger lt_stamp before insert or update on public.partner_notes
  for each row execute function public.lt_stamp_lww();
alter publication supabase_realtime add table public.partner_notes;
