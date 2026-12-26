\set ON_ERROR_STOP on
create role anon; create role authenticated; create schema auth; create schema storage;
grant usage on schema auth, storage, public to anon, authenticated;
create table auth.users(id uuid primary key default gen_random_uuid(), email text, email_confirmed_at timestamptz);
create table auth.identities(user_id uuid, provider text, identity_data jsonb);
create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('t.uid', true),'')::uuid $$;
create table storage.buckets(id text primary key, name text, public bool, file_size_limit bigint, allowed_mime_types text[]);
create table storage.objects(id uuid default gen_random_uuid(), bucket_id text, name text);
alter table storage.objects enable row level security; grant all on storage.objects to anon, authenticated;
\i schema.sql
insert into public.members values ('one@example.com','a'),('two@example.com','b');
create table t(n text, ok bool);
do $$ begin insert into auth.users(email) values('stranger@example.org'); insert into t values('stranger login refused',false);
exception when others then insert into t values('stranger login refused',true); end $$;
do $$ begin insert into auth.users(email) values(null); insert into t values('login without email refused',false);
exception when others then insert into t values('login without email refused',true); end $$;
insert into auth.users values('00000000-0000-0000-0000-00000000000a','One@Example.com',now()),('00000000-0000-0000-0000-00000000000b','two@example.com',now());
insert into auth.identities values('00000000-0000-0000-0000-00000000000a','google','{"email":"one@example.com"}'),('00000000-0000-0000-0000-00000000000b','email','{"email":"two@example.com"}');
do $$ begin update auth.users set email='evil@example.org' where email='two@example.com'; insert into t values('email swap refused',false);
exception when others then insert into t values('email swap refused',true); end $$;
-- a stranger that slipped past the door (trigger off)
alter table auth.users disable trigger guard_login;
insert into auth.users values('00000000-0000-0000-0000-00000000000c','stranger@example.org',now());
insert into auth.identities values('00000000-0000-0000-0000-00000000000c','google','{"email":"stranger@example.org"}');
alter table auth.users enable trigger guard_login;
grant all on t to anon, authenticated;
-- member
set role authenticated; set t.uid='00000000-0000-0000-0000-00000000000a';
select public.patch_item('goal:1','goal','{"title":"x","n":1}'); select public.patch_item('goal:1','goal','{"title":"y","n":null}');
insert into t select 'member reads and patches', (select data from public.items where id='goal:1')='{"title":"y"}'::jsonb;
insert into t select 'history kept with author', (select count(*) from public.history where who='a')=1;
insert into t select 'author stamped', (select updated_by from public.items where id='goal:1')='a';
insert into storage.objects(bucket_id,name) values('photos','p.jpg');
do $$ begin perform 1 from public.members; insert into t values('member cannot read the list',false); exception when others then insert into t values('member cannot read the list',true); end $$;
do $$ begin delete from public.items; insert into t values('nobody hard deletes',false); exception when others then insert into t values('nobody hard deletes',true); end $$;
do $$ begin perform public.backup(); insert into t values('backup is not callable',false); exception when others then insert into t values('backup is not callable',true); end $$;
-- stranger with a session, and a listed email without Google
do $$ declare u text; begin foreach u in array array['00000000-0000-0000-0000-00000000000c','00000000-0000-0000-0000-00000000000b',''] loop
 perform set_config('t.uid',u,false);
 insert into t select 'reads nothing: '||u, (select count(*) from public.items)=0 and (select count(*) from public.history)=0 and (select count(*) from storage.objects)=0 and public.whoami() is null;
 begin perform public.patch_item('goal:2','goal','{}'); insert into t values('writes nothing: '||u,false); exception when others then insert into t values('writes nothing: '||u,true); end;
 begin perform public.patch_item('goal:1','goal','{"title":"hacked"}'); insert into t values('changes nothing: '||u,false); exception when others then insert into t values('changes nothing: '||u,true); end;
 begin insert into storage.objects(bucket_id,name) values('photos','x'); insert into t values('uploads nothing: '||u,false); exception when others then insert into t values('uploads nothing: '||u,true); end;
end loop; end $$;
reset role; set role anon;
do $$ begin perform 1 from public.items; insert into t values('anon has no access',false); exception when others then insert into t values('anon has no access',true); end $$;
do $$ begin perform public.whoami(); insert into t values('anon cannot ask whoami',false); exception when others then insert into t values('anon cannot ask whoami',true); end $$;
reset role; select public.backup();
insert into t select 'weekly copy works', (select jsonb_array_length(items) from public.backups)=1;
select n, case when ok then 'ok' else 'FAIL' end r from t;
