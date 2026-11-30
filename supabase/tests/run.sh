#!/usr/bin/env bash
# Roda migrations + testes SQL num Postgres local (porta 54329) com um shim de auth do Supabase.
set -euo pipefail
P="psql -h /tmp/pgrun -p 54329 -U postgres -v ON_ERROR_STOP=1 -q"
DB=portal_run
$P -d postgres -c "drop database if exists $DB" -c "create database $DB"
$P -d $DB <<'SQL'
create schema auth;
create table auth.users(id uuid primary key default gen_random_uuid());
create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
do $$ begin if not exists (select from pg_roles where rolname='anon') then create role anon nologin; end if; if not exists (select from pg_roles where rolname='authenticated') then create role authenticated nologin; end if; end $$;
grant usage on schema public, auth to anon, authenticated;
SQL
for f in supabase/migrations/*.sql; do $P -d $DB -f "$f"; done
for t in ${@:-supabase/tests/*.test.sql}; do $P -d $DB -t -f "$t"; done
