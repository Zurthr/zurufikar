-- Highlights: a rarity (colour) and an optional item-kind word per highlighted piece.
-- Safe to run more than once; it only adds columns.
alter table public.experiences add column if not exists rarity text check (rarity in ('legendary', 'radiant', 'mythic'));
alter table public.experiences add column if not exists kind_label text;
alter table public.projects add column if not exists rarity text check (rarity in ('legendary', 'radiant', 'mythic'));
alter table public.projects add column if not exists kind_label text;
