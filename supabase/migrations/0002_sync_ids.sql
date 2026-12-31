-- Lantun 0002: client-generated ids for idempotent offline-first sync. Safe to re-run.
-- Sync inserts rows with ON CONFLICT DO NOTHING, which needs the client to supply the id.

begin;

grant insert (id) on table public.patients to authenticated;
grant insert (id) on table public.level_history to authenticated;

commit;
