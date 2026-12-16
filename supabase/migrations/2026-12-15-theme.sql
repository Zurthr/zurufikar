-- One-off for the live database: the site-wide colour palette, picked in /admin > Palette.
-- theme is the palette id in use; palettes holds the ones added with [+].
alter table public.profile add column if not exists theme text not null default '1.0';
alter table public.profile drop constraint if exists profile_theme_check;
alter table public.profile add column if not exists palettes jsonb not null default '[]';
alter table public.profile drop column if exists palette; -- from an earlier draft of this file
