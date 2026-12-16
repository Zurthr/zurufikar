-- One-off for a database that already has content: lets a project point at the role it
-- was built in, and a post point at a project and/or a role. Safe to run twice.
-- (schema.sql has the same lines, so re-running schema.sql works too.)

alter table public.projects add column if not exists experience_id bigint references public.experiences (id) on delete set null;
alter table public.posts add column if not exists project_id bigint references public.projects (id) on delete set null;
alter table public.posts add column if not exists experience_id bigint references public.experiences (id) on delete set null;

-- Tie the existing internship projects to their roles (only where nothing is set yet)
update public.projects set experience_id = (select id from public.experiences where organisation = 'SKK Migas' order by start desc limit 1)
  where slug = 'nl-analytics' and experience_id is null;
update public.projects set experience_id = (select id from public.experiences where organisation = 'Bank Indonesia' order by start desc limit 1)
  where slug = 'portal-data-external' and experience_id is null;
