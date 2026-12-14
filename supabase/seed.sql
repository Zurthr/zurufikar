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
  (1, false, null, 1, 'AI Ops and Data Engineer', 'Huawei', 'Jakarta', 'onsite', '2026-10', null, array[]::text[]),
  (2, false, null, 2, 'Quality Assurance Engineer', 'FWD Insurance SG', 'Singapore', 'remote', '2026-08', '2026-10', array[]::text[]),
  (3, false, null, 3, 'Software Engineer', 'Turkish Aerospace', 'Ankara', 'onsite', '2026-06', '2026-07', array[]::text[]),
  (4, false, null, 3, 'Software Engineer', 'SKK Migas', 'Jakarta', 'hybrid', '2026-03', '2026-07', array['Built a natural language interface for querying operational analytics.']::text[]),
  (5, false, null, 4, 'Lead Coordinator, data warehouse, BI and data mining', 'DASPRO Laboratory', 'Bandung', 'onsite', '2025-03', '2026-07', array['Led the Data Mining practicum for over 900 students at Telkom University, coordinating with lecturers, laboratories and the dean of FRI.']::text[]),
  (6, false, null, 3, 'Software Engineer', 'Bank Indonesia', 'Jakarta', 'onsite', '2025-07', '2025-09', array['Built the front office of Portal Data External as a Vue single-page app, in the Data and Innovation Department.', 'Earned extension offers and the best participant award at a design thinking event.']::text[]),
  (7, false, null, 5, 'President', 'Student English Society, Telkom University', 'Bandung', 'onsite', '2024-12', '2025-11', array['Led a full rebrand of the society and the build of its own website.']::text[]),
  (8, false, null, 5, 'Talent Management Team Lead', 'AIESEC in NTU', 'Singapore', 'onsite', '2024-08', '2025-01', array['Ran weekly local committee meetings and worked with outgoing exchange to reach 200+ NTU exchange participants.']::text[]),
  (9, false, null, 5, 'IISMA Student Representative', 'NTU', 'Singapore', 'onsite', '2024-03', '2025-01', array['Led the NTU IISMA awardees, coordinating with the ministry''s IISMA office, GEM NTU and the Indonesian Embassy in Singapore.']::text[]);

insert into public.projects (sort, images, kind, slug, title, summary, problem, role, result, stack, cover, links, year, featured) values
  (1, array[]::text[], 'project', 'aksara', 'AKSARA', 'A discovery platform for AI and ML literacy: books, communities and events in one place.', 'Learning material, discussion and events for digital literacy live in separate places.', 'Product design and full-stack build.', 'A working Nuxt platform backed by a Python recommendation engine.', array['Nuxt', 'Vue', 'TypeScript', 'Python']::text[], null, '[{"label":"GitHub","url":"https://github.com/Zurthr/AKSARA"}]'::jsonb, 2025, true),
  (2, array[]::text[], 'experience', 'nl-analytics', 'Natural language analytics', 'An interface for asking questions of analytics data in plain language.', null, 'Software engineer intern: interface, query layer and evaluation.', 'Details pending client approval.', array['Python', 'LLMs', 'SQL', 'Vue']::text[], null, '[]'::jsonb, 2026, true),
  (3, array[]::text[], 'experience', 'portal-data-external', 'Portal Data External', 'The front office of Bank Indonesia''s external data portal, where outside users reach monetary data.', 'External users needed one fast, clear way to find and download published monetary data.', 'Software engineer intern: built the single-page front office in Vue.', 'Shipped the front office; earned an extension offer.', array['Vue', 'TypeScript', 'REST']::text[], '/Assets/Videos/BIMain.mp4', '[]'::jsonb, 2025, true),
  (4, array[]::text[], 'project', 'archipel-map', 'Archipel Map', 'An interactive map built with Laravel and Vue.', null, null, null, array['Laravel', 'Vue']::text[], '/Assets/Videos/ArchipelMain.mp4', '[]'::jsonb, 2026, false),
  (5, array[]::text[], 'project', 'hdb-affordability', 'Singapore HDB Affordability Dashboard', 'A dashboard on public housing affordability in Singapore.', null, null, null, array['Tableau']::text[], null, '[]'::jsonb, 2024, false),
  (6, array[]::text[], 'project', 'cassava-leaf', 'Cassava Leaf Disease Classification', 'An image classification model that detects cassava leaf diseases.', null, null, null, array['Python', 'TensorFlow']::text[], null, '[]'::jsonb, 2024, false),
  (7, array[]::text[], 'project', 'academify', 'Academify', 'An education app for teachers and students to manage their learning.', null, null, null, array['Laravel']::text[], '/Assets/Images/AcademifyMain.png', '[]'::jsonb, 2025, false),
  (8, array[]::text[], 'project', 'fruity-froggy', 'Fruity Froggy', 'A small game made in 2022, published on itch.io.', null, null, null, array['Game']::text[], null, '[]'::jsonb, 2022, false);

insert into public.posts (slug, title, excerpt, body, cover, tags, status, published_at) values
  ('rebuilding-this-site', 'Rebuilding this site', 'Why the portfolio moved from a space theme to a build manual, and what it runs on now.', 'The old site was a space-themed single page. This one reads like a build manual: each project is a figure, each job a changelog entry.

## What it runs on

- **Nuxt** for pages, rendered on the server
- **Supabase** for the database, sign-in and image storage
- A small admin at `/admin` for posts, projects and experience

## What stayed

The pixel font, the Minecraft line, and the idea of a journey from creations to experience to contact.

*Edit or delete this post from the admin.*', null, array['meta']::text[], 'published', '2026-12-12');

insert into public.skills (name, "group", sort) values
  ('AI products', 'Focus', 1),
  ('Data engineering', 'Focus', 2),
  ('Full-stack', 'Focus', 3),
  ('UI design', 'Focus', 4),
  ('Vue', 'Tools', 5),
  ('Nuxt', 'Tools', 6),
  ('Laravel', 'Tools', 7),
  ('React', 'Tools', 8),
  ('Python', 'Tools', 9),
  ('SQL', 'Tools', 10),
  ('Tableau', 'Tools', 11),
  ('Framer', 'Tools', 12);

insert into public.recommendations (sort, person_name, title, company, person_image, company_image, message) values
  (1, 'Izzafi A.', 'Data Eng.', 'TEDxTelkom', '/Assets/Chat/Ijapi.svg', '/Assets/Chat/TedXRound.svg', 'Versatile full-stack developer and adaptive leader who empowers his team and drives results. Highly self-driven.'),
  (2, 'Zulfa U.', 'Sr. UI/UX Dev.', 'Bank Indonesia', '/Assets/Chat/Zulfa.svg', '/Assets/Chat/biround.png', 'Adaptable engineer, quickly learned BI''s practices, consistently shipped amazing results. Sociable and dependable.'),
  (3, 'Sheva Z.A', 'Content Lead', 'TEDxNTU', '/Assets/Chat/Sheva.svg', '/Assets/Chat/TedXRound.svg', 'Empathetic leader, very communicative and empowers teams with diverse perspectives. Collaborative and growth-oriented.');

