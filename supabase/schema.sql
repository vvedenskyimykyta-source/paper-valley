-- Paper Valley: one table of items, one list of people, one lock.
-- Nobody outside public.members can create a login, read a row or open a photo.

create table public.members (
  email text primary key check (email = lower(email)),
  who   text not null unique check (who in ('a','b'))
);
alter table public.members enable row level security;
revoke all on public.members from public, anon, authenticated;

-- 1. The door. A login for any other email is never created.
create function public.guard_login() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.email is null or not exists (select 1 from public.members m where m.email = lower(new.email)) then
    raise exception 'This hub is closed' using errcode = '42501';
  end if;
  return new;
end $$;
revoke all on function public.guard_login() from public, anon, authenticated;
create trigger guard_login before insert or update of email on auth.users
  for each row execute function public.guard_login();

-- 2. Who is asking. Reads the login table, not what the browser says.
--    Only a confirmed Google identity with a listed email counts.
create function public.whoami() returns text
language sql stable security definer set search_path = '' as $$
  select m.who
  from auth.users u
  join public.members m on m.email = lower(u.email)
  where u.id = (select auth.uid())
    and u.email_confirmed_at is not null
    and exists (select 1 from auth.identities i
                where i.user_id = u.id and i.provider = 'google'
                  and lower(i.identity_data->>'email') = m.email)
$$;
revoke all on function public.whoami() from public, anon;
grant execute on function public.whoami() to authenticated;

-- 3. The data.
create table public.items (
  id         text primary key check (length(id) between 1 and 120),
  kind       text not null check (length(kind) between 1 and 40),
  data       jsonb not null default '{}'::jsonb check (jsonb_typeof(data) = 'object' and pg_column_size(data) < 60000),
  gone       boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  updated_by text
);
create index items_kind on public.items (kind) where not gone;
alter table public.items enable row level security;
alter table public.items replica identity full;
revoke all on public.items from public, anon, authenticated;
grant select, insert, update on public.items to authenticated;
create policy "members read"   on public.items for select to authenticated using ((select public.whoami()) is not null);
create policy "members add"    on public.items for insert to authenticated with check ((select public.whoami()) is not null);
create policy "members change" on public.items for update to authenticated using ((select public.whoami()) is not null) with check ((select public.whoami()) is not null);

-- 4. Every change is kept, with its author.
create table public.history (
  id   bigint generated always as identity primary key,
  item text not null,
  at   timestamptz not null default now(),
  who  text,
  was  jsonb
);
create index history_item on public.history (item, at desc);
alter table public.history enable row level security;
revoke all on public.history from public, anon, authenticated;
grant select on public.history to authenticated;
create policy "members read history" on public.history for select to authenticated using ((select public.whoami()) is not null);

create function public.stamp() returns trigger
language plpgsql security definer set search_path = '' as $$
declare me text := public.whoami();
begin
  new.updated_at := now();
  new.updated_by := me;
  if tg_op = 'UPDATE' then
    new.created_at := old.created_at;
    new.id := old.id;
    new.kind := old.kind;
    insert into public.history(item, who, was) values (old.id, me, old.data || jsonb_build_object('_gone', old.gone));
  end if;
  return new;
end $$;
revoke all on function public.stamp() from public, anon, authenticated;
create trigger stamp before insert or update on public.items for each row execute function public.stamp();

-- Change only the fields that were touched, so two people can edit one card at once.
create function public.patch_item(p_id text, p_kind text, p_patch jsonb, p_gone boolean default false) returns void
language sql security invoker set search_path = '' as $$
  insert into public.items as i (id, kind, data, gone)
  values (p_id, p_kind, jsonb_strip_nulls(p_patch), p_gone)
  on conflict (id) do update
    set data = jsonb_strip_nulls(i.data || p_patch), gone = p_gone
$$;
revoke all on function public.patch_item(text, text, jsonb, boolean) from public, anon;
grant execute on function public.patch_item(text, text, jsonb, boolean) to authenticated;

-- 5. Photos: a private bucket behind the same lock.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('photos', 'photos', false, 5242880, array['image/jpeg','image/png','image/webp'])
on conflict (id) do nothing;
create policy "members see photos" on storage.objects for select to authenticated using (bucket_id = 'photos' and (select public.whoami()) is not null);
create policy "members add photos" on storage.objects for insert to authenticated with check (bucket_id = 'photos' and (select public.whoami()) is not null);

-- 6. A weekly copy of everything, the last twelve are kept.
create table public.backups (at timestamptz primary key default now(), items jsonb not null);
alter table public.backups enable row level security;
revoke all on public.backups from public, anon, authenticated;
create function public.backup() returns void
language sql security definer set search_path = '' as $$
  insert into public.backups(items) select coalesce(jsonb_agg(to_jsonb(i)), '[]'::jsonb) from public.items i;
  delete from public.backups where at not in (select at from public.backups order by at desc limit 12);
$$;
revoke all on function public.backup() from public, anon, authenticated;

-- 7. A daily knock keeps a free database awake. It tells nothing.
create function public.knock() returns boolean language sql stable set search_path = '' as $$ select true $$;
revoke all on function public.knock() from public;
grant execute on function public.knock() to anon, authenticated;
