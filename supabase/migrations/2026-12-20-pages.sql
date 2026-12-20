-- Pages: rich bodies, galleries with alt text and captions, experience pages, drafts and history.
-- One-off for the live database (schema.sql already has all of this for new projects).
-- Safe to run more than once: it only adds columns, tables and policies, and fills new columns once.

-- ── Galleries ────────────────────────────────────────────────────────────────
-- media: [{ src, alt, caption, w, h, kind: 'image' | 'video' }], in display order.
-- It replaces images text[]. The old column stays for now and the admin keeps it in step,
-- so a build deployed before this change still shows photos; a later migration drops it.
alter table public.projects add column if not exists media jsonb not null default '[]' check (jsonb_typeof(media) = 'array');
alter table public.experiences add column if not exists media jsonb not null default '[]' check (jsonb_typeof(media) = 'array');

create or replace function public.media_from_urls(urls text[]) returns jsonb
language sql immutable as $$
  select coalesce(jsonb_agg(jsonb_build_object(
    'src', u, 'alt', '', 'caption', null, 'w', null, 'h', null,
    'kind', case when u ~* '\.(mp4|webm)$' then 'video' else 'image' end
  ) order by o), '[]'::jsonb)
  from unnest(urls) with ordinality as t(u, o)
$$;
update public.projects set media = public.media_from_urls(images) where media = '[]'::jsonb and cardinality(images) > 0;
update public.experiences set media = public.media_from_urls(images) where media = '[]'::jsonb and cardinality(images) > 0;

-- ── Page bodies and page chrome ───────────────────────────────────────────────
-- body_json: the block editor's document (TipTap / ProseMirror JSON). When it is set it wins;
-- posts without it keep rendering their Markdown body.
-- icon: an emoji or short glyph shown by the title. cover_pos: the cover's vertical focus, 0–100.
alter table public.posts add column if not exists body_json jsonb;
alter table public.projects add column if not exists body_json jsonb;
alter table public.experiences add column if not exists body_json jsonb;
alter table public.posts add column if not exists icon text;
alter table public.projects add column if not exists icon text;
alter table public.experiences add column if not exists icon text;
alter table public.posts add column if not exists cover_pos smallint check (cover_pos between 0 and 100);
alter table public.projects add column if not exists cover_pos smallint check (cover_pos between 0 and 100);
alter table public.experiences add column if not exists cover_pos smallint check (cover_pos between 0 and 100);

-- Search and social overrides for posts (empty = title, excerpt, cover)
alter table public.posts add column if not exists seo_title text;
alter table public.posts add column if not exists seo_description text;
alter table public.posts add column if not exists og_image text;

-- ── Experience pages: /experience/<slug> ───────────────────────────────────────
-- Filled once as organisation-role; a repeat at the same place gets -2, -3, newest first.
alter table public.experiences add column if not exists slug text;
update public.experiences e set slug = s.slug
from (
  select id, base || case when n > 1 then '-' || n else '' end as slug
  from (
    select id, base, row_number() over (partition by base order by start desc, id) as n
    from (
      select id, start, trim(both '-' from regexp_replace(lower(organisation || ' ' || role), '[^a-z0-9]+', '-', 'g')) as base
      from public.experiences
    ) b
  ) c
) s
where e.id = s.id and e.slug is null;
create unique index if not exists experiences_slug_key on public.experiences (slug);

-- ── Last edited: kept by the database on every change ─────────────────────────
-- The editor uses it to notice a page that changed somewhere else since it was opened.
alter table public.projects add column if not exists updated_at timestamptz not null default now();
alter table public.experiences add column if not exists updated_at timestamptz not null default now();

create or replace function public.touch_updated_at() returns trigger
language plpgsql as $$
begin
  new.updated_at := now();
  return new;
end $$;

do $$
declare t text;
begin
  foreach t in array array['posts', 'projects', 'experiences'] loop
    execute format('drop trigger if exists touch_updated_at on public.%I', t);
    execute format('create trigger touch_updated_at before update on public.%I for each row execute function public.touch_updated_at()', t);
  end loop;
end $$;

-- ── Drafts and history (admin only) ───────────────────────────────────────────
-- A draft holds unpublished edits to a page that is already live, so the public page only
-- changes on "Publish changes". These are separate tables because the content tables are
-- readable by anyone: a draft column there would leak unpublished text.
create table if not exists public.drafts (
  collection text not null check (collection in ('posts', 'projects', 'experiences')),
  row_id bigint not null,
  data jsonb not null,
  updated_at timestamptz not null default now(),
  primary key (collection, row_id)
);

-- A copy of a page at a point in time, to look back at or restore.
create table if not exists public.revisions (
  id bigint generated by default as identity primary key,
  collection text not null check (collection in ('posts', 'projects', 'experiences')),
  row_id bigint not null,
  data jsonb not null,
  reason text not null default 'save' check (reason in ('save', 'publish', 'restore')),
  created_at timestamptz not null default now()
);
create index if not exists revisions_page_idx on public.revisions (collection, row_id, created_at desc);

grant select, insert, update, delete on public.drafts, public.revisions to authenticated;
grant usage, select on all sequences in schema public to authenticated;

alter table public.drafts enable row level security;
alter table public.revisions enable row level security;
drop policy if exists "admin only" on public.drafts;
create policy "admin only" on public.drafts for all using (public.is_admin()) with check (public.is_admin());
drop policy if exists "admin only" on public.revisions;
create policy "admin only" on public.revisions for all using (public.is_admin()) with check (public.is_admin());
