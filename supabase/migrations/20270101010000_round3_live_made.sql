-- Round 3, part G: `live.made` is the server's time, not the laptop's. Two devices never agree to the
-- second, and the phone must not take something new for something old. Only adds; no row is changed.
create or replace function public.lt_live_made()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  new.made := (extract(epoch from clock_timestamp()) * 1000)::bigint;
  return new;
end;
$$;
revoke all on function public.lt_live_made() from public, anon;
-- Not when `wake` writes down who asked.
create trigger lt_live_made before insert or update of body on public.live
  for each row execute function public.lt_live_made();
