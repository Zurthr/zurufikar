-- Project page preview: an interactive demo (a page shown in a frame) and a preview video, beside the cover image.
-- The preview player shows the first of interactive, video, image that a project has. Safe to run more than once.
alter table public.projects add column if not exists demo_url text;
alter table public.projects add column if not exists preview_video text;
