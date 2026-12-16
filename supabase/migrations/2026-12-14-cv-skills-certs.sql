-- Syncs skills, certifications and awards with the August 2026 CV, LinkedIn and the Huawei certificates.
-- REPLACES both lists (skills and certifications are emptied first), so run it only if
-- you haven't added your own entries in the admin since, or re-add them after.

-- Awards carry only a year, so let the date be YYYY as well as YYYY-MM
alter table public.certifications drop constraint if exists certifications_date_check;
alter table public.certifications add constraint certifications_date_check check (date ~ '^\d{4}(-\d{2})?$');

delete from public.skills;
insert into public.skills (name, "group", sort) values
  ('AI products', 'Focus', 1),
  ('Data engineering', 'Focus', 2),
  ('Full-stack', 'Focus', 3),
  ('UI design', 'Focus', 4),
  ('Vue', 'Software engineering', 10),
  ('Nuxt', 'Software engineering', 11),
  ('React', 'Software engineering', 12),
  ('Next.js', 'Software engineering', 107),
  ('Node.js', 'Software engineering', 108),
  ('Laravel', 'Software engineering', 13),
  ('REST APIs', 'Software engineering', 110),
  ('SPA architecture', 'Software engineering', 111),
  ('Secure coding', 'Software engineering', 112),
  ('Python', 'Data and BI', 14),
  ('SQL', 'Data and BI', 15),
  ('Pandas', 'Data and BI', 115),
  ('PySpark', 'Data and BI', 16),
  ('Scikit-learn', 'Data and BI', 117),
  ('Pentaho ETL', 'Data and BI', 118),
  ('Dimensional modelling (Kimball)', 'Data and BI', 119),
  ('Azure SQL', 'Data and BI', 120),
  ('Power BI', 'Data and BI', 17),
  ('Looker Studio', 'Data and BI', 122),
  ('Tableau', 'Data and BI', 123),
  ('Figma', 'UI/UX', 18),
  ('Framer', 'UI/UX', 19),
  ('Wireframing', 'UI/UX', 126),
  ('Prototyping', 'UI/UX', 127),
  ('Design systems', 'UI/UX', 128),
  ('Cypress', 'Testing and security', 20),
  ('Selenium', 'Testing and security', 130),
  ('Laravel Dusk', 'Testing and security', 131),
  ('Jest', 'Testing and security', 132),
  ('Jenkins', 'Testing and security', 133),
  ('ESLint', 'Testing and security', 134),
  ('OWASP', 'Testing and security', 21),
  ('Agile/Scrum', 'Methods', 136),
  ('Extreme Programming', 'Methods', 137),
  ('SDLC', 'Methods', 138),
  ('Root cause analysis', 'Methods', 139),
  ('COBIT', 'Methods', 140),
  ('English (IELTS 8.0, C2)', 'Languages', 141),
  ('Indonesian (native)', 'Languages', 142);

delete from public.certifications;
insert into public.certifications (title, issuer, date, kind) values
  ('GDE Certification, Associate (Agent Development Engineer)', 'Huawei', '2026-12', 'certification'),
  ('PrePosition Competence Certification for Maintenance Service', 'Huawei', '2026-11', 'certification'),
  ('Cyber Security Certificate for Service Work', 'Huawei', '2026-11', 'certification'),
  ('GDE Certification, Entry Level (Application Orchestrator, Network Assurance and O&M)', 'Huawei', '2026-11', 'certification'),
  ('Certified System Analyst', 'BNSP, Indonesian National Professional Certification Board', '2025-11', 'certification'),
  ('Student Leadership and Management Training (LKMM basic and intermediate)', 'Indonesian Ministry of Education', '2025-02', 'certification'),
  ('IELTS Academic 8.0 of 9.0 (C2, proficient user)', 'IDP', '2023-03', 'certification'),
  ('3rd place, Expo Capstone Project FRI, of 265 teams (AKSARA)', 'Telkom University', '2026-01', 'award'),
  ('Guest speaker, Telkom Open House', 'Telkom University', '2025', 'award'),
  ('Speaker, Training for Trainers 2025', 'Telkom University Education Movement (TEAM)', '2025-02', 'award'),
  ('Best Presenter, IISMA Culturise, representing IISMA NTU', 'IISMA', '2024', 'award'),
  ('IISMA awardee, one of 40 from Telkom University', 'Indonesian Ministry of Education', '2024', 'award');
