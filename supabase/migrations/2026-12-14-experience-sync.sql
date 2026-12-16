-- Syncs experiences with LinkedIn (roles and dates) and the August 2026 CV (bullets).
-- Updates the roles already in the database in place, so their ids, highlights and project
-- links survive, then adds the roles LinkedIn has that the site didn't. Safe to run twice.

update public.experiences set role = 'AI Ops Engineer', start = '2026-11', "end" = null, mode = 'onsite', bullets = array['Data engineering for AI operations: processing, validating and integrating data so it stays reliable.', 'Helps deploy and monitor data-driven solutions with cross-functional teams, and reports on data quality.']::text[]
  where organisation ilike '%Huawei%' and role ilike '%';
update public.experiences set role = 'Software Quality Assurance Engineer', start = '2026-08', "end" = '2026-11', mode = 'remote', bullets = array['Manual, functional, regression, API and UAT testing of insurance web apps and IBM iSeries systems.', 'Tracked defects in Jira and kept test cases and evidence in Confluence through to release.']::text[]
  where organisation ilike '%FWD%' and role ilike '%';
update public.experiences set role = 'Software Engineer', start = '2026-06', "end" = '2026-08', mode = 'onsite', bullets = array['R&D on software for a fighter aircraft program, building and testing components in Python and Rust.', 'Prototyping, validation, debugging and performance analysis with the engineering teams; details under NDA.']::text[]
  where organisation ilike '%Turkish Aerospace%' and role ilike '%';
update public.experiences set role = 'Software Engineer', start = '2026-03', "end" = '2026-08', mode = 'hybrid', bullets = array['Researched an AI-assisted cost-recovery framework, then joined to lead its design and build for national energy financial supervisors.', 'Replaced fixed dashboards with natural language querying: 60% faster time-to-insight for non-technical users.', 'Built a backend-for-frontend that puts critical financial anomalies first: 124% more responsive.']::text[]
  where organisation ilike '%SKK Migas%' and role ilike '%';
update public.experiences set role = 'Data Mining Practicum Coordinator', start = '2025-03', "end" = '2025-08', mode = 'hybrid', bullets = array['Ran Telkom University''s 2025 Data Mining practicum for 600+ Information Systems students, supervising 25 assistants.', 'Curated modules on preprocessing, modelling and visualisation; new feedback surveys lifted satisfaction 47% over 2024.']::text[]
  where organisation ilike '%DASPRO%' and role ilike '%';
update public.experiences set role = 'Software Engineer', start = '2025-07', "end" = '2025-10', mode = 'onsite', bullets = array['Led front-end architecture for the External Data Portal: a Vue and Node.js single-page app for secure public access to national financial data.', 'Cut user access steps by 50% and improved page load times by 140%.', 'Earned extension offers and the best participant award at a design thinking event.']::text[]
  where organisation ilike '%Bank Indonesia%' and role ilike '%';
update public.experiences set role = 'President', start = '2024-10', "end" = '2025-11', mode = 'hybrid', bullets = array['Led a 400+ member society running 25 concurrent projects, through a full rebrand and its own website.', 'Moved the community onto Discord and WhatsApp, with n8n automations for its workflows.']::text[]
  where organisation ilike '%Student English Society%' and role ilike 'President%';
update public.experiences set role = 'Talent Management Team Lead', start = '2024-08', "end" = '2024-12', mode = 'onsite', bullets = array['Ran and emceed weekly committee meetings, and worked with outgoing exchange to reach 200+ NTU exchange participants.', 'Coordinated joint initiatives with other AIESEC chapters.']::text[]
  where organisation ilike '%AIESEC%' and role ilike '%';
update public.experiences set role = 'IISMA Student Representative', start = '2024-03', "end" = '2025-02', mode = 'onsite', bullets = array['Selected from 15,200+ applicants for the fully funded IISMA scholarship.', 'Represented the NTU awardees, coordinating with NTU, IISMA management and the Indonesian Embassy.', 'Automated scholarship admin with Google Sheets and Apps Script, cutting manual reporting work.']::text[]
  where organisation ilike 'NTU' and role ilike '%IISMA%';

-- Roles only on LinkedIn
insert into public.experiences (role, organisation, location, mode, start, "end", bullets, tag_id, sort)
select 'Brand Ambassador', 'BCA Digital', 'Jakarta', null, '2025-12', '2026-05', array['Brand ambassador for blu by BCA Digital.']::text[], (select id from public.tags where name = 'Contract'), 100
where not exists (select 1 from public.experiences where organisation = 'BCA Digital' and role = 'Brand Ambassador');
insert into public.experiences (role, organisation, location, mode, start, "end", bullets, tag_id, sort)
select 'Data Warehouse Practicum Coordinator', 'DASPRO Laboratory', 'Bandung', null, '2025-09', '2026-01', array['Coordinated data warehousing, ETL (Pentaho) and Power BI practicums for 600+ students, supervising 16 assistants.', 'Set up scheduling and document systems that cut clashes for lecturers and students.']::text[], (select id from public.tags where name = 'Part-time'), 100
where not exists (select 1 from public.experiences where organisation = 'DASPRO Laboratory' and role = 'Data Warehouse Practicum Coordinator');
insert into public.experiences (role, organisation, location, mode, start, "end", bullets, tag_id, sort)
select 'Head of Financing and Community Services', 'Student English Society, Telkom University', 'Bandung', null, '2023-10', '2024-10', array['Led the financing and community services team, creating outgoing community service programs.']::text[], (select id from public.tags where name = 'Organisation'), 100
where not exists (select 1 from public.experiences where organisation = 'Student English Society, Telkom University' and role = 'Head of Financing and Community Services');
insert into public.experiences (role, organisation, location, mode, start, "end", bullets, tag_id, sort)
select 'GNU SES 2024 Project Manager', 'Student English Society, Telkom University', 'Bandung', null, '2024-01', '2024-03', array[]::text[], (select id from public.tags where name = 'Organisation'), 100
where not exists (select 1 from public.experiences where organisation = 'Student English Society, Telkom University' and role = 'GNU SES 2024 Project Manager');
insert into public.experiences (role, organisation, location, mode, start, "end", bullets, tag_id, sort)
select 'Competition Handling Staff, TACES 2023', 'Student English Society, Telkom University', 'Bandung', null, '2023-09', '2023-12', array[]::text[], (select id from public.tags where name = 'Organisation'), 100
where not exists (select 1 from public.experiences where organisation = 'Student English Society, Telkom University' and role = 'Competition Handling Staff, TACES 2023');
