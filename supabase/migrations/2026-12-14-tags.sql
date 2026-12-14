-- One-off for a database that already has content: adds experience tags and moves
-- "Intern", "management trainee" and "contract" out of the role names into tags.
-- Run AFTER re-running schema.sql (which creates the tags table and tag_id column).
-- Safe to run twice. Does not touch anything else.

insert into public.tags (name, color) values
  ('Management trainee', '#ff6b2c'),
  ('Contract', '#4fa3ff'),
  ('Internship', '#3ecf8e'),
  ('Part-time', '#f5c542'),
  ('Organisation', '#b38cff')
on conflict (name) do nothing;

update public.experiences set role = 'AI Ops and Data Engineer',
  tag_id = (select id from public.tags where name = 'Management trainee')
  where role = 'AI Ops and Data Engineer, management trainee';

update public.experiences set role = 'Quality Assurance Engineer',
  tag_id = (select id from public.tags where name = 'Contract')
  where role = 'Quality Assurance Engineer, contract';

update public.experiences set role = 'Software Engineer',
  tag_id = (select id from public.tags where name = 'Internship')
  where role = 'Software Engineer Intern';

update public.experiences set tag_id = (select id from public.tags where name = 'Part-time')
  where organisation = 'DASPRO Laboratory' and tag_id is null;

update public.experiences set tag_id = (select id from public.tags where name = 'Organisation')
  where organisation in ('Student English Society, Telkom University', 'AIESEC in NTU', 'NTU') and tag_id is null;
