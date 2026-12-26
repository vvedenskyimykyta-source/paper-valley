-- Needs Supabase itself: live updates and the weekly copy.
alter publication supabase_realtime add table public.items;
create extension if not exists pg_cron;
select cron.schedule('hub-weekly-copy', '0 3 * * 1', 'select public.backup()');
