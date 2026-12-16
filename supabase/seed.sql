-- Generated from shared/seed.ts. Safe to re-run: it clears content tables first.
truncate public.tags, public.experiences, public.projects, public.posts, public.skills, public.certifications, public.recommendations restart identity;
delete from public.profile;

insert into public.profile (id, name, headline, role, location, minecraft_line, bio, email, links, cv_url) values
  (1, 'Zur', 'Looking to [optimize|automate|untangle|ship|scale] [complex solutions|repetitive workflows|messy data|smart AI products|data pipelines] with [simple work].', 'AI Ops and Data Engineer', 'Jakarta, Indonesia', 'Zur builds wonders in Minecraft, though his main craft lies in real life solutions.', 'Engineer working across AI operations, data platforms and the interfaces people use to reach them. Information Systems at Telkom University (GPA 3.91 of 4.00), plus computer science at NTU Singapore.', null, '[{"label":"LinkedIn","url":"https://www.linkedin.com/in/daffamzulfikar/"},{"label":"GitHub","url":"https://github.com/zurthr"},{"label":"Instagram","url":"https://www.instagram.com/zurufikar/"}]'::jsonb, null);

insert into public.tags (name, color) values
  ('Management trainee', '#ff6b2c'),
  ('Contract', '#4fa3ff'),
  ('Internship', '#3ecf8e'),
  ('Part-time', '#f5c542'),
  ('Organisation', '#b38cff');

insert into public.experiences (sort, featured, cover, tag_id, role, organisation, location, mode, start, "end", bullets) values
  (1, false, null, 1, 'AI Ops Engineer', 'Huawei', 'Jakarta', 'onsite', '2026-11', null, array['Data engineering for AI operations: processing, validating and integrating data so it stays reliable.', 'Helps deploy and monitor data-driven solutions with cross-functional teams, and reports on data quality.']::text[]),
  (2, false, null, 2, 'Software Quality Assurance Engineer', 'FWD Insurance SG', 'Singapore', 'remote', '2026-08', '2026-11', array['Manual, functional, regression, API and UAT testing of insurance web apps and IBM iSeries systems.', 'Tracked defects in Jira and kept test cases and evidence in Confluence through to release.']::text[]),
  (3, false, null, 3, 'Software Engineer', 'Turkish Aerospace', 'Ankara', 'onsite', '2026-06', '2026-08', array['R&D on software for a fighter aircraft program, building and testing components in Python and Rust.', 'Prototyping, validation, debugging and performance analysis with the engineering teams; details under NDA.']::text[]),
  (4, false, null, 3, 'Software Engineer', 'SKK Migas', 'Jakarta', 'hybrid', '2026-03', '2026-08', array['Researched an AI-assisted cost-recovery framework, then joined to lead its design and build for national energy financial supervisors.', 'Replaced fixed dashboards with natural language querying: 60% faster time-to-insight for non-technical users.', 'Built a backend-for-frontend that puts critical financial anomalies first: 124% more responsive.']::text[]),
  (5, false, null, 2, 'Brand Ambassador', 'BCA Digital', 'Jakarta', null, '2025-12', '2026-05', array['Brand ambassador for blu by BCA Digital.']::text[]),
  (6, false, null, 4, 'Data Mining Practicum Coordinator', 'DASPRO Laboratory', 'Bandung', 'hybrid', '2025-03', '2025-08', array['Ran Telkom University''s 2025 Data Mining practicum for 600+ Information Systems students, supervising 25 assistants.', 'Curated modules on preprocessing, modelling and visualisation; new feedback surveys lifted satisfaction 47% over 2024.']::text[]),
  (7, false, null, 4, 'Data Warehouse Practicum Coordinator', 'DASPRO Laboratory', 'Bandung', null, '2025-09', '2026-01', array['Coordinated data warehousing, ETL (Pentaho) and Power BI practicums for 600+ students, supervising 16 assistants.', 'Set up scheduling and document systems that cut clashes for lecturers and students.']::text[]),
  (8, false, null, 3, 'Software Engineer', 'Bank Indonesia', 'Jakarta', 'onsite', '2025-07', '2025-10', array['Led front-end architecture for the External Data Portal: a Vue and Node.js single-page app for secure public access to national financial data.', 'Cut user access steps by 50% and improved page load times by 140%.', 'Earned extension offers and the best participant award at a design thinking event.']::text[]),
  (9, false, null, 5, 'President', 'Student English Society, Telkom University', 'Bandung', 'hybrid', '2024-10', '2025-11', array['Led a 400+ member society running 25 concurrent projects, through a full rebrand and its own website.', 'Moved the community onto Discord and WhatsApp, with n8n automations for its workflows.']::text[]),
  (10, false, null, 5, 'Talent Management Team Lead', 'AIESEC in NTU', 'Singapore', 'onsite', '2024-08', '2024-12', array['Ran and emceed weekly committee meetings, and worked with outgoing exchange to reach 200+ NTU exchange participants.', 'Coordinated joint initiatives with other AIESEC chapters.']::text[]),
  (11, false, null, 5, 'IISMA Student Representative', 'NTU', 'Singapore', 'onsite', '2024-03', '2025-02', array['Selected from 15,200+ applicants for the fully funded IISMA scholarship.', 'Represented the NTU awardees, coordinating with NTU, IISMA management and the Indonesian Embassy.', 'Automated scholarship admin with Google Sheets and Apps Script, cutting manual reporting work.']::text[]),
  (12, false, null, 5, 'Head of Financing and Community Services', 'Student English Society, Telkom University', 'Bandung', null, '2023-10', '2024-10', array['Led the financing and community services team, creating outgoing community service programs.']::text[]),
  (13, false, null, 5, 'GNU SES 2024 Project Manager', 'Student English Society, Telkom University', 'Bandung', null, '2024-01', '2024-03', array[]::text[]),
  (14, false, null, 5, 'Competition Handling Staff, TACES 2023', 'Student English Society, Telkom University', 'Bandung', null, '2023-09', '2023-12', array[]::text[]);

insert into public.projects (sort, images, kind, experience_id, slug, title, summary, problem, role, result, stack, cover, links, year, featured) values
  (1, array[]::text[], 'project', null, 'aksara', 'AKSARA', 'A discovery platform for AI and ML literacy: books, communities and events in one place.', 'Learning material, discussion and events for digital literacy live in separate places.', 'Product design and full-stack build.', 'A working Nuxt platform backed by a Python recommendation engine.', array['Nuxt', 'Vue', 'TypeScript', 'Python']::text[], null, '[{"label":"GitHub","url":"https://github.com/Zurthr/AKSARA"}]'::jsonb, 2025, true),
  (2, array[]::text[], 'experience', 4, 'nl-analytics', 'Natural language analytics', 'An interface for asking questions of analytics data in plain language.', null, 'Software engineer intern: interface, query layer and evaluation.', 'Details pending client approval.', array['Python', 'LLMs', 'SQL', 'Vue']::text[], null, '[]'::jsonb, 2026, true),
  (3, array[]::text[], 'experience', 8, 'portal-data-external', 'Portal Data External', 'The front office of Bank Indonesia''s external data portal, where outside users reach monetary data.', 'External users needed one fast, clear way to find and download published monetary data.', 'Software engineer intern: built the single-page front office in Vue.', 'Shipped the front office; earned an extension offer.', array['Vue', 'TypeScript', 'REST']::text[], '/Assets/Videos/BIMain.mp4', '[]'::jsonb, 2025, true),
  (4, array[]::text[], 'project', null, 'archipel-map', 'Archipel Map', 'An interactive map built with Laravel and Vue.', null, null, null, array['Laravel', 'Vue']::text[], '/Assets/Videos/ArchipelMain.mp4', '[]'::jsonb, 2026, false),
  (5, array[]::text[], 'project', null, 'hdb-affordability', 'Singapore HDB Affordability Dashboard', 'A dashboard on public housing affordability in Singapore.', null, null, null, array['Tableau']::text[], null, '[]'::jsonb, 2024, false),
  (6, array[]::text[], 'project', null, 'cassava-leaf', 'Cassava Leaf Disease Classification', 'An image classification model that detects cassava leaf diseases.', null, null, null, array['Python', 'TensorFlow']::text[], null, '[]'::jsonb, 2024, false),
  (7, array[]::text[], 'project', null, 'academify', 'Academify', 'An education app for teachers and students to manage their learning.', null, null, null, array['Laravel']::text[], '/Assets/Images/AcademifyMain.png', '[]'::jsonb, 2025, false),
  (8, array[]::text[], 'project', null, 'fruity-froggy', 'Fruity Froggy', 'A small game made in 2022, published on itch.io.', null, null, null, array['Game']::text[], null, '[]'::jsonb, 2022, false);

insert into public.posts (slug, title, excerpt, body, cover, tags, status, published_at, project_id, experience_id) values
  ('rebuilding-this-site', 'Rebuilding this site', 'Why the portfolio moved from a space theme to a build manual, and what it runs on now.', 'The old site was a space-themed single page. This one reads like a build manual: each project is a figure, each job a changelog entry.

## What it runs on

- **Nuxt** for pages, rendered on the server
- **Supabase** for the database, sign-in and image storage
- A small admin at `/admin` for posts, projects and experience

## What stayed

The pixel font, the Minecraft line, and the idea of a journey from creations to experience to contact.

*Edit or delete this post from the admin.*', null, array['meta']::text[], 'published', '2026-12-12', null, null);

insert into public.skills (name, "group", sort) values
  ('AI products', 'Focus', 1),
  ('Data engineering', 'Focus', 2),
  ('Full-stack', 'Focus', 3),
  ('UI design', 'Focus', 4),
  ('Vue', 'Software engineering', 10),
  ('Nuxt', 'Software engineering', 11),
  ('React', 'Software engineering', 12),
  ('Laravel', 'Software engineering', 13),
  ('Python', 'Data and BI', 14),
  ('SQL', 'Data and BI', 15),
  ('PySpark', 'Data and BI', 16),
  ('Power BI', 'Data and BI', 17),
  ('Figma', 'UI/UX', 18),
  ('Framer', 'UI/UX', 19),
  ('Cypress', 'Testing and security', 20),
  ('OWASP', 'Testing and security', 21),
  ('Next.js', 'Software engineering', 107),
  ('Node.js', 'Software engineering', 108),
  ('REST APIs', 'Software engineering', 110),
  ('SPA architecture', 'Software engineering', 111),
  ('Secure coding', 'Software engineering', 112),
  ('Pandas', 'Data and BI', 115),
  ('Scikit-learn', 'Data and BI', 117),
  ('Pentaho ETL', 'Data and BI', 118),
  ('Dimensional modelling (Kimball)', 'Data and BI', 119),
  ('Azure SQL', 'Data and BI', 120),
  ('Looker Studio', 'Data and BI', 122),
  ('Tableau', 'Data and BI', 123),
  ('Wireframing', 'UI/UX', 126),
  ('Prototyping', 'UI/UX', 127),
  ('Design systems', 'UI/UX', 128),
  ('Selenium', 'Testing and security', 130),
  ('Laravel Dusk', 'Testing and security', 131),
  ('Jest', 'Testing and security', 132),
  ('Jenkins', 'Testing and security', 133),
  ('ESLint', 'Testing and security', 134),
  ('Agile/Scrum', 'Methods', 136),
  ('Extreme Programming', 'Methods', 137),
  ('SDLC', 'Methods', 138),
  ('Root cause analysis', 'Methods', 139),
  ('COBIT', 'Methods', 140),
  ('English (IELTS 8.0, C2)', 'Languages', 141),
  ('Indonesian (native)', 'Languages', 142);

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

insert into public.recommendations (sort, person_name, title, company, person_image, company_image, message) values
  (1, 'Izzafi A.', 'Data Eng.', 'TEDxTelkom', '/Assets/Chat/Ijapi.svg', '/Assets/Chat/TedXRound.svg', 'Versatile full-stack developer and adaptive leader who empowers his team and drives results. Highly self-driven.'),
  (2, 'Zulfa U.', 'Sr. UI/UX Dev.', 'Bank Indonesia', '/Assets/Chat/Zulfa.svg', '/Assets/Chat/biround.png', 'Adaptable engineer, quickly learned BI''s practices, consistently shipped amazing results. Sociable and dependable.'),
  (3, 'Sheva Z.A', 'Content Lead', 'TEDxNTU', '/Assets/Chat/Sheva.svg', '/Assets/Chat/TedXRound.svg', 'Empathetic leader, very communicative and empowers teams with diverse perspectives. Collaborative and growth-oriented.');

