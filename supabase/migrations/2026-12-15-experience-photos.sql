-- One-off for the live database: photos per experience (admin > Experience > Photos).
alter table public.experiences add column if not exists images text[] not null default '{}';
