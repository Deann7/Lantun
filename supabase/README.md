# Supabase setup

Requires PostgreSQL 15+ (default for new Supabase projects).

## Run order (SQL editor)

1. `migrations/0001_init.sql`: tables, triggers, RLS, RPCs, weekly view, `recordings` bucket. Safe to re-run.
2. `migrations/0002_sync_ids.sql`: lets the app supply `patients.id` and `level_history.id` so sync is idempotent. Safe to re-run.
3. `migrations/0003_community.sql`: Komunitas (posts, replies, reports, moderation RPCs, feeds, 6 sample posts). Safe to re-run. Review before running.
4. `seed.sql`: no data; safe to skip.
5. Dashboard, Authentication, Providers: enable Email. For local testing, turn off "Confirm email" if you do not want to verify addresses.
6. Copy the project URL and the anon (publishable) key into `.env.local` (see `.env.example`).

Komunitas admins and verified professionals are managed only in the SQL editor:

```sql
insert into public.app_admins (user_id) values ('<auth user uuid>');
insert into public.health_professional_verifications (user_id, profession, verified_by)
values ('<profile uuid>', 'Terapis wicara', '<admin uuid>');
```

`tests/0003_community_rls.sql` checks the community policies in one rolled-back transaction.

Sign-ups choose a role through user metadata: `{ "role": "patient" | "therapist", "display_name": "...", "locale": "id" | "en" }`. Any other role makes sign-up fail. Without a role the user is a patient.

## Access model

- The owner has full CRUD on their own patient and related rows.
- A linked therapist can only read. Writes go through RPCs: `review_attempt`, `set_patient_plan`.
- Links are created by `create_invite_code` (owner, 7 days, one pending code) and `redeem_invite_code` (therapist, single use).
- Therapist review columns, `profiles.role` and `invite_codes` are not writable directly (column grants plus RLS).
- Recordings live in the private `recordings` bucket at `{patient_id}/{session_id}/{attempt_id}.{webm|mp4|m4a}`, max 5 MB.

Redeeming a code has no attempt throttle. Add rate limiting (for example an Edge Function) before a public launch.

## Verification queries

Run each as the postgres role in the SQL editor.

```sql
-- 1. RLS is on for every table, and the bucket is private with the right limits.
select c.relname, c.relrowsecurity as rls
from pg_class c join pg_namespace n on n.oid = c.relnamespace
where n.nspname = 'public' and c.relkind = 'r'
order by c.relname;

select id, public, file_size_limit, allowed_mime_types from storage.buckets where id = 'recordings';
```

```sql
-- 2. RPCs are executable by authenticated only (anon must be false).
select p.proname,
       has_function_privilege('authenticated', p.oid, 'execute') as authenticated,
       has_function_privilege('anon', p.oid, 'execute') as anon
from pg_proc p join pg_namespace n on n.oid = p.pronamespace
where n.nspname = 'public'
  and p.proname in ('create_invite_code', 'redeem_invite_code', 'review_attempt', 'set_patient_plan')
order by p.proname;
```

```sql
-- 3. Sign-up trigger and policy coverage (every table should list at least one policy).
select tgname, tgenabled from pg_trigger where tgname = 'on_auth_user_created';

select tablename, count(*) as policies
from pg_policies
where schemaname in ('public', 'storage')
group by tablename
order by tablename;
```

## Types

`src/types/database.types.ts` follows the `supabase gen types` shape. Replace it with:

```bash
npx supabase gen types typescript --project-id <project-ref> --schema public > src/types/database.types.ts
```
