-- Lantun 0003_community: RLS and rule checks. Plain SQL, no extensions.
--
-- How to run: after 0001 and 0003 are applied, paste this whole file into the Supabase SQL
-- editor (or `psql -f`). Everything happens inside one transaction that ends with ROLLBACK,
-- so no data is kept. Every check prints `ok ...`; a failing check aborts with `FAIL ...`.

begin;

-- Helpers live in `public` only for the duration of this transaction.
create function public.tt_as(uid uuid) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claim.sub', uid::text, true);
  perform set_config('role', 'authenticated', true);
end $$;

create function public.tt_anon() returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claim.sub', '', true);
  perform set_config('role', 'anon', true);
end $$;

create function public.tt_reset() returns void language plpgsql as $$
begin
  perform set_config('role', 'none', true);
  perform set_config('request.jwt.claim.sub', '', true);
end $$;

create function public.tt_assert(cond boolean, msg text) returns void language plpgsql as $$
begin
  if cond is not true then raise exception 'FAIL %', msg; end if;
  raise notice 'ok   %', msg;
end $$;

create function public.tt_count(q text) returns integer language plpgsql as $$
declare n integer;
begin
  execute 'with t as (' || q || ') select count(*)::integer from t' into n;
  return n;
end $$;

-- Runs q and passes only if it raises the given SQLSTATE (or any error when code is null).
create function public.tt_denied(q text, msg text, code text default null) returns void
language plpgsql as $$
declare failed boolean := false; state text;
begin
  begin
    execute q;
  exception when others then
    failed := true;
    get stacked diagnostics state = returned_sqlstate;
  end;
  if not failed then raise exception 'FAIL % (no error)', msg; end if;
  if code is not null and state is distinct from code then
    raise exception 'FAIL % (got SQLSTATE %, wanted %)', msg, state, code;
  end if;
  raise notice 'ok   %', msg;
end $$;

-- Fixtures: three people (profiles are created by the sign-up trigger from 0001).
insert into auth.users (id, email) values
  ('11111111-1111-4111-8111-111111111111', 'author@example.test'),
  ('22222222-2222-4222-8222-222222222222', 'other@example.test'),
  ('33333333-3333-4333-8333-333333333333', 'admin@example.test');
insert into public.app_admins (user_id) values ('33333333-3333-4333-8333-333333333333');

-- ---------------------------------------------------------------------------
-- 1. Reading
-- ---------------------------------------------------------------------------

select public.tt_anon();
select public.tt_assert(public.tt_count('select 1 from public.community_feed') >= 6,
  'anon can read the published sample posts');
select public.tt_denied('select reject_reason from public.community_posts',
  'anon cannot read reject_reason', '42501');
select public.tt_denied($q$insert into public.community_posts (section, title, body)
  values ('cerita', 'Judul percobaan', 'Isi percobaan yang cukup panjang untuk lolos.')$q$,
  'anon cannot insert posts', '42501');
select public.tt_denied('select * from public.app_admins', 'anon cannot read app_admins', '42501');
select public.tt_reset();

-- ---------------------------------------------------------------------------
-- 2. Writing as a normal author
-- ---------------------------------------------------------------------------

select public.tt_as('11111111-1111-4111-8111-111111111111');
insert into public.community_posts (section, title, body)
values ('cerita', 'Cerita pertama saya',
        'Ini cerita pertama saya tentang berlatih di rumah bersama keluarga.');
-- Clients cannot choose ids, so pin a known one (as the table owner) for the checks below.
select public.tt_reset();
update public.community_posts set id = 'aaaaaaaa-0000-4000-8000-000000000001'
  where title = 'Cerita pertama saya';
select public.tt_as('11111111-1111-4111-8111-111111111111');
select public.tt_assert(
  (select status::text from public.community_posts where id = 'aaaaaaaa-0000-4000-8000-000000000001') = 'pending',
  'a new post is pending');
select public.tt_assert(
  (select author_alias from public.community_posts where id = 'aaaaaaaa-0000-4000-8000-000000000001') = 'Anggota Lantun',
  'the alias never falls back to an e-mail based name');
select public.tt_denied($q$insert into public.community_posts (section, title, body, status)
  values ('cerita', 'Judul percobaan', 'Isi percobaan yang cukup panjang untuk lolos.', 'published')$q$,
  'an author cannot choose the status on insert', '42501');
select public.tt_denied($q$update public.community_posts set status = 'published'
  where id = 'aaaaaaaa-0000-4000-8000-000000000001'$q$,
  'an author cannot set the status on update', '42501');
select public.tt_denied($q$update public.community_posts set author_id = '22222222-2222-4222-8222-222222222222'
  where id = 'aaaaaaaa-0000-4000-8000-000000000001'$q$,
  'an author cannot change author_id', '42501');
select public.tt_denied($q$insert into public.community_posts (section, title, body)
  values ('cerita', 'ab', 'pendek')$q$, 'title and body length are enforced', '23514');
select public.tt_assert(public.tt_count(
  $q$select 1 from public.community_posts where id = 'aaaaaaaa-0000-4000-8000-000000000001'$q$) = 1,
  'the author sees their own pending post');
select public.tt_assert(public.tt_count($q$update public.community_posts set title = 'Cerita pertama saya (revisi)'
  where id = 'aaaaaaaa-0000-4000-8000-000000000001' returning 1$q$) = 1,
  'the author may edit a pending post');
select public.tt_reset();

select public.tt_anon();
select public.tt_assert(public.tt_count(
  $q$select 1 from public.community_posts where id = 'aaaaaaaa-0000-4000-8000-000000000001'$q$) = 0,
  'anon cannot see a pending post');
select public.tt_reset();

select public.tt_as('22222222-2222-4222-8222-222222222222');
select public.tt_assert(public.tt_count(
  $q$select 1 from public.community_posts where id = 'aaaaaaaa-0000-4000-8000-000000000001'$q$) = 0,
  'another user cannot see someone else''s pending post');
select public.tt_assert(public.tt_count($q$update public.community_posts set title = 'Dibajak oleh orang lain'
  where id = 'aaaaaaaa-0000-4000-8000-000000000001' returning 1$q$) = 0,
  'another user cannot edit someone else''s post');
select public.tt_denied($q$select public.moderate_post('aaaaaaaa-0000-4000-8000-000000000001', 'publish')$q$,
  'a non-admin cannot call moderate_post', '42501');
select public.tt_denied($q$select public.moderate_reply('aaaaaaaa-0000-4000-8000-000000000001', 'publish')$q$,
  'a non-admin cannot call moderate_reply', '42501');
select public.tt_denied($q$insert into public.app_admins (user_id) values ('22222222-2222-4222-8222-222222222222')$q$,
  'a user cannot make themselves admin', '42501');
select public.tt_denied($q$insert into public.health_professional_verifications (user_id, profession)
  values ('22222222-2222-4222-8222-222222222222', 'Terapis wicara')$q$,
  'a user cannot verify themselves as a professional', '42501');
select public.tt_reset();

-- ---------------------------------------------------------------------------
-- 3. Moderation
-- ---------------------------------------------------------------------------

select public.tt_as('33333333-3333-4333-8333-333333333333');
select public.tt_assert(public.tt_count(
  $q$select 1 from public.community_posts where id = 'aaaaaaaa-0000-4000-8000-000000000001'$q$) = 1,
  'an admin sees pending posts');
select public.tt_denied($q$select public.moderate_post('aaaaaaaa-0000-4000-8000-000000000001', 'reject')$q$,
  'rejecting requires a reason', '22023');
select public.tt_denied($q$select public.moderate_post('aaaaaaaa-0000-4000-8000-000000000001', 'delete')$q$,
  'unknown actions are refused', '22023');
select public.moderate_post('aaaaaaaa-0000-4000-8000-000000000001', 'publish');
select public.tt_assert(
  (select published_at is not null from public.community_posts where id = 'aaaaaaaa-0000-4000-8000-000000000001'),
  'publishing sets published_at');
select public.tt_reset();

select public.tt_anon();
select public.tt_assert(public.tt_count(
  $q$select 1 from public.community_feed where id = 'aaaaaaaa-0000-4000-8000-000000000001'$q$) = 1,
  'anon can read a published post through the feed');
select public.tt_reset();

select public.tt_as('11111111-1111-4111-8111-111111111111');
select public.tt_assert(public.tt_count($q$update public.community_posts set title = 'Diubah setelah terbit'
  where id = 'aaaaaaaa-0000-4000-8000-000000000001' returning 1$q$) = 0,
  'an author cannot edit a post once it is published');
select public.tt_reset();

-- Replies: only on published posts, always pending first.
select public.tt_as('22222222-2222-4222-8222-222222222222');
insert into public.community_replies (post_id, body)
values ('aaaaaaaa-0000-4000-8000-000000000001', 'Terima kasih sudah berbagi.');
select public.tt_reset();
update public.community_replies set id = 'bbbbbbbb-0000-4000-8000-000000000001'
  where body = 'Terima kasih sudah berbagi.';
select public.tt_as('22222222-2222-4222-8222-222222222222');
select public.tt_assert(
  (select status::text from public.community_replies where id = 'bbbbbbbb-0000-4000-8000-000000000001') = 'pending',
  'a new reply is pending');
select public.tt_reset();

select public.tt_anon();
select public.tt_assert(public.tt_count(
  $q$select 1 from public.community_reply_feed where id = 'bbbbbbbb-0000-4000-8000-000000000001'$q$) = 0,
  'a pending reply is hidden from anon');
select public.tt_reset();

select public.tt_as('33333333-3333-4333-8333-333333333333');
select public.moderate_reply('bbbbbbbb-0000-4000-8000-000000000001', 'publish');
select public.moderate_post('aaaaaaaa-0000-4000-8000-000000000001', 'hide');
select public.tt_reset();

select public.tt_anon();
select public.tt_assert(public.tt_count(
  $q$select 1 from public.community_feed where id = 'aaaaaaaa-0000-4000-8000-000000000001'$q$) = 0,
  'a hidden post disappears from the feed');
select public.tt_reset();

select public.tt_as('22222222-2222-4222-8222-222222222222');
select public.tt_denied($q$insert into public.community_replies (post_id, body)
  values ('aaaaaaaa-0000-4000-8000-000000000001', 'Balasan untuk tulisan yang disembunyikan')$q$,
  'replies are refused on posts that are not published', '42501');
select public.tt_reset();

-- ---------------------------------------------------------------------------
-- 4. Verified professionals
-- ---------------------------------------------------------------------------

select public.tt_as('33333333-3333-4333-8333-333333333333');
select public.moderate_post('aaaaaaaa-0000-4000-8000-000000000001', 'publish');
insert into public.health_professional_verifications (user_id, profession)
values ('11111111-1111-4111-8111-111111111111', 'Terapis wicara');
select public.tt_reset();

select public.tt_anon();
select public.tt_assert(
  (select is_verified_professional from public.community_feed where id = 'aaaaaaaa-0000-4000-8000-000000000001'),
  'only an admin-verified author gets the professional badge');
select public.tt_assert(
  (select not is_verified_professional from public.community_feed
     where id = 'a0000000-0000-4000-8000-000000000001'),
  'sample posts carry no professional badge');
select public.tt_denied('select profession from public.health_professional_verifications',
  'the profession column stays private', '42501');
select public.tt_reset();

-- ---------------------------------------------------------------------------
-- 5. Reports
-- ---------------------------------------------------------------------------

select public.tt_as('22222222-2222-4222-8222-222222222222');
insert into public.community_reports (post_id, reason, note)
values ('aaaaaaaa-0000-4000-8000-000000000001', 'spam', 'Terlihat seperti iklan');
select public.tt_denied($q$insert into public.community_reports (post_id, reason)
  values ('aaaaaaaa-0000-4000-8000-000000000001', 'spam')$q$,
  'the same report cannot be filed twice', '23505');
select public.tt_denied($q$insert into public.community_reports (post_id, reply_id, reason)
  values ('aaaaaaaa-0000-4000-8000-000000000001', 'bbbbbbbb-0000-4000-8000-000000000001', 'kasar')$q$,
  'a report targets exactly one thing', '23514');
select public.tt_assert(public.tt_count('select 1 from public.community_reports') = 0,
  'reporters cannot read reports, not even their own');
select public.tt_reset();

select public.tt_anon();
select public.tt_denied($q$insert into public.community_reports (post_id, reason)
  values ('aaaaaaaa-0000-4000-8000-000000000001', 'spam')$q$,
  'anon cannot report', '42501');
select public.tt_reset();

select public.tt_as('33333333-3333-4333-8333-333333333333');
select public.tt_assert(public.tt_count('select 1 from public.community_reports') = 1,
  'admins can read reports');
select public.tt_reset();

-- ---------------------------------------------------------------------------
-- 6. Rate limits: 5 posts and 20 replies per user per 24 hours
-- ---------------------------------------------------------------------------

select public.tt_as('22222222-2222-4222-8222-222222222222');
do $$
begin
  for i in 1..5 loop
    insert into public.community_posts (section, title, body)
    values ('ilmu', 'Tulisan nomor ' || i, 'Isi tulisan nomor ' || i || ' yang cukup panjang untuk lolos.');
  end loop;
end $$;
select public.tt_denied($q$insert into public.community_posts (section, title, body)
  values ('ilmu', 'Tulisan ke enam', 'Isi tulisan ke enam yang cukup panjang untuk lolos.')$q$,
  'the 6th post within 24 hours is refused with a friendly message', 'P0001');
select public.tt_reset();

select public.tt_as('11111111-1111-4111-8111-111111111111');
do $$
begin
  for i in 1..20 loop
    insert into public.community_replies (post_id, body)
    values ('a0000000-0000-4000-8000-000000000001', 'Balasan nomor ' || i);
  end loop;
end $$;
select public.tt_denied($q$insert into public.community_replies (post_id, body)
  values ('a0000000-0000-4000-8000-000000000001', 'Balasan ke dua puluh satu')$q$,
  'the 21st reply within 24 hours is refused', 'P0001');
select public.tt_reset();

select 'ALL OK' as result;

rollback;
