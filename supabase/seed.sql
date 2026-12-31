-- Lantun seed
-- Intentionally contains no rows. Songs and phrases are catalogued in the app
-- (referenced by text ids), and accounts must be created through Supabase Auth,
-- which fires handle_new_user to create the profile.
-- Re-running this file is always safe.

select 'seed ok: no reference data required' as note;
