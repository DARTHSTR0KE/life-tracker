#!/usr/bin/env bash
# Runs every migration and the checks in this folder on a new, empty Postgres on this computer.
# It never connects to Supabase. Needs Postgres 15 or later; not as root (Postgres refuses that).
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
bin="$(ls -d /usr/lib/postgresql/*/bin 2>/dev/null | tail -1 || true)"
export PATH="${bin:+$bin:}$PATH"
dir="$(mktemp -d)"
trap 'pg_ctl -D "$dir/data" -m immediate stop >/dev/null 2>&1 || true; rm -rf "$dir"' EXIT
initdb -D "$dir/data" -U postgres --auth=trust >/dev/null
pg_ctl -D "$dir/data" -o "-k $dir -c listen_addresses=''" -w -l "$dir/log" start >/dev/null
db() { psql -h "$dir" -U postgres -v ON_ERROR_STOP=1 -q "$@"; }
# What Supabase brings along.
db <<'SQL'
create role anon; create role authenticated; create role service_role bypassrls;
create schema auth; grant usage on schema auth, public to anon, authenticated;
create table auth.users (id uuid primary key);
create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
create publication supabase_realtime;
SQL
for f in "$here"/../migrations/*.sql; do db -f "$f"; done
for f in "$here"/*.sql; do db -f "$f" 2>&1 | sed 's/^psql:[^ ]* //'; done
