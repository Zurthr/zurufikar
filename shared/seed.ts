/*
 * Seed content, taken from the CV table in the redesign brief and the old Spacefolio site.
 * The site falls back to this when Supabase is not configured, and `npm run seed:sql`
 * turns it into supabase/seed.sql. Lines marked CONFIRM need a check before going live.
 * Phone number deliberately left out.
 */
import type { Certification, Experience, MediaItem, PageDoc, Post, Profile, Project, Recommendation, Skill, Tag } from './types'
import { experienceSlugBase } from './media.ts' // .ts: scripts/seed-sql.mjs runs this file in plain Node

export const profile: Profile = {
  theme: '1.0',
  name: 'Zur',
  headline: 'I handle [optimizing|automating|untangling|shipping|scaling] [complex solutions|repetitive workflows|messy data|smart AI products|data pipelines] with [ease|quick work|zero fuss|speed|ease].',
  role: 'AI Ops and Data Engineer', // CONFIRM: CV says Software Engineer
  location: 'Jakarta, Indonesia',
  minecraft_line: 'Zur builds wonders in Minecraft, though his main craft lies in real life solutions.',
  bio: 'Engineer working across AI operations, data platforms and the interfaces people use to reach them. Information Systems at Telkom University (GPA 3.91 of 4.00), plus computer science at NTU Singapore.',
  email: null, // CONFIRM: add a public contact address
  links: [
    { label: 'LinkedIn', url: 'https://www.linkedin.com/in/daffamzulfikar/' },
    { label: 'GitHub', url: 'https://github.com/zurthr' },
    { label: 'Instagram', url: 'https://www.instagram.com/zurufikar/' },
  ],
  cv_url: null,
}

let e = 0
// Tag ids follow this order (seed.sql restarts the id sequence)
export const tags: Tag[] = [
  { id: 1, name: 'Management trainee', color: '#ff6b2c' },
  { id: 2, name: 'Contract', color: '#4fa3ff' },
  { id: 3, name: 'Internship', color: '#3ecf8e' },
  { id: 4, name: 'Part-time', color: '#f5c542' },
  { id: 5, name: 'Organisation', color: '#b38cff' },
]
const TAG = { trainee: 1, contract: 2, intern: 3, partTime: 4, org: 5 } as const

// slug: organisation-role, as the pages migration makes them (no two seed roles share one)
const exp = (x: Omit<Experience, 'id' | 'slug' | 'sort' | 'featured' | 'cover' | 'tag_id' | 'tag' | 'media'> & Partial<Pick<Experience, 'slug' | 'featured' | 'cover' | 'tag_id' | 'media'>>): Experience =>
  ({ id: ++e, slug: experienceSlugBase(x), sort: e, featured: false, cover: null, tag_id: null, media: [], body_json: null, ...x })

export const experiences: Experience[] = [
  // Roles and dates follow LinkedIn; bullets keep the CV's numbers
  exp({ role: "AI Ops Engineer", tag_id: TAG.trainee, organisation: "Huawei", location: "Jakarta", mode: "onsite", start: "2026-11", end: null, bullets: ["Data engineering for AI operations: processing, validating and integrating data so it stays reliable.", "Helps deploy and monitor data-driven solutions with cross-functional teams, and reports on data quality."] }),
  exp({ role: "Software Quality Assurance Engineer", tag_id: TAG.contract, organisation: "FWD Insurance SG", location: "Singapore", mode: "remote", start: "2026-08", end: "2026-11", bullets: ["Manual, functional, regression, API and UAT testing of insurance web apps and IBM iSeries systems.", "Tracked defects in Jira and kept test cases and evidence in Confluence through to release."] }),
  exp({ role: "Software Engineer", tag_id: TAG.intern, organisation: "Turkish Aerospace", location: "Ankara", mode: "onsite", start: "2026-06", end: "2026-08", bullets: ["R&D on software for a fighter aircraft program, building and testing components in Python and Rust.", "Prototyping, validation, debugging and performance analysis with the engineering teams; details under NDA."] }),
  exp({ role: "Software Engineer", tag_id: TAG.intern, organisation: "SKK Migas", location: "Jakarta", mode: "hybrid", start: "2026-03", end: "2026-08", bullets: ["Researched an AI-assisted cost-recovery framework, then joined to lead its design and build for national energy financial supervisors.", "Replaced fixed dashboards with natural language querying: 60% faster time-to-insight for non-technical users.", "Built a backend-for-frontend that puts critical financial anomalies first: 124% more responsive."] }),
  exp({ role: "Brand Ambassador", tag_id: TAG.contract, organisation: "BCA Digital", location: "Jakarta", mode: null, start: "2025-12", end: "2026-05", bullets: ["Brand ambassador for blu by BCA Digital."] }),
  exp({ role: "Data Mining Practicum Coordinator", tag_id: TAG.partTime, organisation: "DASPRO Laboratory", location: "Bandung", mode: "hybrid", start: "2025-03", end: "2025-08", bullets: ["Ran Telkom University's 2025 Data Mining practicum for 600+ Information Systems students, supervising 25 assistants.", "Curated modules on preprocessing, modelling and visualisation; new feedback surveys lifted satisfaction 47% over 2024."] }),
  exp({ role: "Data Warehouse Practicum Coordinator", tag_id: TAG.partTime, organisation: "DASPRO Laboratory", location: "Bandung", mode: null, start: "2025-09", end: "2026-01", bullets: ["Coordinated data warehousing, ETL (Pentaho) and Power BI practicums for 600+ students, supervising 16 assistants.", "Set up scheduling and document systems that cut clashes for lecturers and students."] }),
  exp({ role: "Software Engineer", tag_id: TAG.intern, organisation: "Bank Indonesia", location: "Jakarta", mode: "onsite", start: "2025-07", end: "2025-10", bullets: ["Led front-end architecture for the External Data Portal: a Vue and Node.js single-page app for secure public access to national financial data.", "Cut user access steps by 50% and improved page load times by 140%.", "Earned extension offers and the best participant award at a design thinking event."] }),
  exp({ role: "President", tag_id: TAG.org, organisation: "Student English Society, Telkom University", location: "Bandung", mode: "hybrid", start: "2024-10", end: "2025-11", bullets: ["Led a 400+ member society running 25 concurrent projects, through a full rebrand and its own website.", "Moved the community onto Discord and WhatsApp, with n8n automations for its workflows."] }),
  exp({ role: "Talent Management Team Lead", tag_id: TAG.org, organisation: "AIESEC in NTU", location: "Singapore", mode: "onsite", start: "2024-08", end: "2024-12", bullets: ["Ran and emceed weekly committee meetings, and worked with outgoing exchange to reach 200+ NTU exchange participants.", "Coordinated joint initiatives with other AIESEC chapters."] }),
  exp({ role: "IISMA Student Representative", tag_id: TAG.org, organisation: "NTU", location: "Singapore", mode: "onsite", start: "2024-03", end: "2025-02", bullets: ["Selected from 15,200+ applicants for the fully funded IISMA scholarship.", "Represented the NTU awardees, coordinating with NTU, IISMA management and the Indonesian Embassy.", "Automated scholarship admin with Google Sheets and Apps Script, cutting manual reporting work."] }),
  exp({ role: "Head of Financing and Community Services", tag_id: TAG.org, organisation: "Student English Society, Telkom University", location: "Bandung", mode: null, start: "2023-10", end: "2024-10", bullets: ["Led the financing and community services team, creating outgoing community service programs."] }),
  exp({ role: "GNU SES 2024 Project Manager", tag_id: TAG.org, organisation: "Student English Society, Telkom University", location: "Bandung", mode: null, start: "2024-01", end: "2024-03", bullets: [] }),
  exp({ role: "Competition Handling Staff, TACES 2023", tag_id: TAG.org, organisation: "Student English Society, Telkom University", location: "Bandung", mode: null, start: "2023-09", end: "2023-12", bullets: [] }),
]

/** Id of the newest role at an organisation, for tying projects and posts to it */
const expAt = (org: string) => experiences.filter((x) => x.organisation === org).sort((a, b) => b.start.localeCompare(a.start))[0]?.id ?? null

let p = 0
// images is left empty: the server fills it from media
const proj = (x: Omit<Project, 'id' | 'sort' | 'images' | 'media' | 'kind' | 'experience_id' | 'experience' | 'posts'> & { media?: Project['media']; kind?: Project['kind']; experience_id?: number | null }): Project =>
  ({ id: ++p, sort: p, images: [], media: [], body_json: null, kind: 'project', experience_id: null, ...x })

/* Block-editor bodies for seed pages: the same JSON the admin's editor saves in body_json */
type N = { type: string; attrs?: Record<string, unknown>; content?: N[]; text?: string; marks?: { type: string; attrs?: Record<string, unknown> }[] }
const txt = (text: string, ...marks: string[]): N => ({ type: 'text', text, ...(marks.length ? { marks: marks.map((type) => ({ type })) } : {}) })
const link = (text: string, href: string): N => ({ type: 'text', text, marks: [{ type: 'link', attrs: { href } }] })
const para = (...c: (N | string)[]): N => ({ type: 'paragraph', content: c.map((x) => (typeof x === 'string' ? txt(x) : x)) })
const head = (level: 2 | 3, text: string): N => ({ type: 'heading', attrs: { level }, content: [txt(text)] })
const list = (type: 'bulletList' | 'orderedList', ...lis: (N | string)[][]): N => ({ type, content: lis.map((c) => ({ type: 'listItem', content: [para(...c)] })) })
const todo = (...lis: [boolean, string][]): N => ({ type: 'taskList', content: lis.map(([checked, t]) => ({ type: 'taskItem', attrs: { checked }, content: [para(t)] })) })
const callout = (tone: 'note' | 'tip' | 'warn' | 'quote', icon: string, ...c: N[]): N => ({ type: 'callout', attrs: { tone, icon }, content: c })
const toggle = (summary: string, ...c: N[]): N => ({ type: 'toggle', attrs: { summary }, content: c })
const code = (language: string, text: string): N => ({ type: 'codeBlock', attrs: { language }, content: [txt(text)] })
const figure = (m: MediaItem): N => ({ type: 'image', attrs: { src: m.src, alt: m.alt, caption: m.caption, w: m.w, h: m.h, frame: m.frame ?? null } })
/** A picture beside some blocks (the "Image and text" block); side is where the picture goes */
const split = (m: MediaItem, side: 'left' | 'right', ...c: N[]): N => ({ type: 'split', attrs: { src: m.src, alt: m.alt, caption: m.caption, w: m.w, h: m.h, frame: m.frame ?? null, side }, content: c })
const doc = (...content: N[]) => ({ type: 'doc', content }) as unknown as PageDoc

/* Harbor's pictures: cut from one screenshot of its Pipeline page */
const H = '/Assets/Images/Harbor/'
const pic = (file: string, w: number, h: number, alt: string, caption: string, frame: MediaItem['frame'] = null): MediaItem =>
  ({ src: H + file, thumb: H + file.replace('.webp', '.thumb.webp'), alt, caption, w, h, kind: 'image', frame })
const harbor = {
  pipeline: pic('harbor-pipeline.webp', 2000, 668, "Harbor's Pipeline page: the sidebar, the four stages from sources to the dashboard, the latest run's steps, and the Lighthouse assistant on the right.", 'The Pipeline page after a manual run.', 'window'),
  stages: pic('harbor-stages.webp', 1185, 125, 'Four stage cards: Sources (snapshot), Harbor pipeline (active), netpool core, mart and semantic (planned), Dashboard and assistant (active).', 'Where Harbor sits: between the raw sources and everything that reads the data.', 'mat'),
  run: pic('harbor-run.webp', 1165, 283, 'The latest run: Extract 0.33 s, Harmonise 1.26 s, Validate 0.08 s, Model 0.93 s, each with a green tick and a one-line result.', 'One run, step by step: 193,841 rows in, 2.72 s end to end.', 'window'),
  lighthouse: pic('harbor-lighthouse.webp', 392, 668, 'The Lighthouse assistant panel: suggested questions about 5G sites, top kabupaten and table quality, and a box to ask about the data pool.', 'The Lighthouse: ask the pool a question in plain language.', 'mat'),
  nav: pic('harbor-nav.webp', 240, 515, "Harbor's sidebar: Overview, Pipeline, Data quality and Catalog under Pool; Footprint and pooling, Network performance, Users and 5G adoption and Experience under Insights; Reports under Work.", 'Pool, Insights, Work: the whole app in one sidebar.', 'mat'),
}

export const projects: Project[] = [
  proj({
    slug: 'harbor',
    kind: 'experience',
    kind_label: 'Data platform',
    experience_id: expAt('Huawei'),
    title: 'Harbor',
    summary: 'Seven telecom databases joined into one clean data pool, with an assistant that answers from the pool and never makes up a number.',
    problem: 'Site data for three operators sat in seven databases, each with its own operator codes, province versions and kabupaten spellings. The same site counted differently in every report, so nobody trusted the totals.',
    role: 'Designed and built it end to end: extraction, harmonisation rules, quality checks, the footprint marts, the dashboards and the Lighthouse assistant.', // CONFIRM: who else worked on it
    result: 'One published pool that the dashboards and the assistant both read. A full run takes 2.7 s on 193,841 rows, and kabupaten that agree across all three operators went from 88 to 446.',
    stack: ['Python', 'SQL', 'LLM tool calling', 'Dashboards'], // CONFIRM: the real tools
    cover: harbor.pipeline.src,
    cover_pos: 20,
    media: [harbor.pipeline, harbor.stages, harbor.run, harbor.lighthouse, harbor.nav],
    links: [],
    year: 2026,
    featured: true,
    rarity: 'legendary',
    body_json: doc(
      callout('note', 'ℹ', para('Built at ', link('Huawei', '/experience/huawei-ai-ops-engineer'), ' as an internal tool. The screens show a snapshot export, so no live system is reachable from here.')),
      head(2, 'Why one pool'),
      para('Each team pulled its own extract and cleaned it its own way. Ask "how many 5G sites does each operator have in Jawa Barat?" and you got three answers, all defensible, none matching.'),
      para('Harbor cleans the data ', txt('once', 'bold'), ', in one place, and everything else (dashboards, reports, the assistant) reads the result. When a number looks wrong, there is one place to fix it.'),
      figure(harbor.stages),
      head(2, 'How a run works'),
      list('orderedList',
        [txt('Extract', 'bold'), ' reads Site_Location from the Engpar export: 193,841 rows.'],
        [txt('Harmonise', 'bold'), ' settles operator codes, the province version, kabupaten names and coordinates.'],
        [txt('Validate', 'bold'), ' runs the data-quality checks. Warnings are published with the data; failures stop the run.'],
        [txt('Model', 'bold'), ' builds the footprint marts and the distances between co-located sites.'],
        [txt('Publish', 'bold'), ' writes the clean set the dashboards and the assistant read.'],
      ),
      figure(harbor.run),
      head(3, 'Harmonising names'),
      para('Most of the work was here. Each operator spells kabupaten its own way ("KAB. BANDUNG BARAT", "Bandung Brt", "Kab Bandung Barat"), so a join on names matched only 88 of them across all three. An alias table maps every spelling to one ID:'),
      code('sql', "-- one ID per kabupaten, whatever each operator calls it\nupdate site_location s\nset    kabupaten_id = a.kabupaten_id\nfrom   kabupaten_alias a\nwhere  upper(trim(s.kabupaten_raw)) = a.alias;"),
      para('After that, 446 kabupaten agree across the three operators, with 50,454 names rewritten along the way. Every rewrite is logged, so a wrong mapping can be traced and undone.'),
      head(2, 'The Lighthouse'),
      callout('quote', '❝', para('Every number comes from Harbor\'s tools, not the model.')),
      split(harbor.lighthouse, 'left',
        head(3, 'Ask, don\'t dig'),
        para('The assistant never answers from memory. It picks one of Harbor\'s tools (a count, a ranking, a quality check), runs it on the published pool and shows its working.'),
        list('bulletList',
          ['Plain-language questions, in Bahasa or English'],
          ['Every answer shows the tool call behind it'],
          ['Report templates behind ', txt('/', 'code')],
        ),
        para('So an answer can be checked the same way a dashboard can.'),
      ),
      toggle('What happens when you ask "Top 10 kabupaten by TSEL sites"',
        list('orderedList',
          ['The model reads the question and picks Harbor\'s ranking tool: sites as the measure, kabupaten as the group, TSEL as the filter.'],
          ['The tool runs one query on the published pool. The model never sees the raw tables.'],
          ['The answer comes back as a table, with the tool call underneath so anyone can rerun it.'],
        ),
      ),
      callout('tip', '/', para('Type ', txt('/', 'code'), ' in the assistant for report templates, like ', txt('/footprint Java', 'code'), '.')),
      head(2, 'What\'s next'),
      todo(
        [true, 'Snapshot pipeline with quality checks'],
        [true, 'Dashboards and the assistant on the published set'],
        [false, 'Connect the live database server'],
        [false, 'netpool: core, mart and semantic layers'],
        [false, 'Scheduled runs'],
      ),
      head(2, 'What I learned'),
      list('bulletList',
        ['The hard part of a data pool is agreeing on names, not building models.'],
        ['Making the assistant call tools instead of answering itself is what made people trust it.'],
      ),
    ),
  }),
  proj({
    slug: 'aksara',
    title: 'AKSARA',
    summary: 'A discovery platform for AI and ML literacy: books, communities and events in one place.',
    problem: 'Learning material, discussion and events for digital literacy live in separate places.', // CONFIRM
    role: 'Product design and full-stack build.',
    result: 'A working Nuxt platform backed by a Python recommendation engine.', // CONFIRM: add a measured outcome
    stack: ['Nuxt', 'Vue', 'TypeScript', 'Python'],
    cover: null,
    links: [{ label: 'GitHub', url: 'https://github.com/Zurthr/AKSARA' }],
    year: 2025,
    featured: true,
  }),
  proj({
    slug: 'nl-analytics',
    kind: 'experience',
    experience_id: expAt('SKK Migas'),
    title: 'Natural language analytics',
    summary: 'An interface for asking questions of analytics data in plain language.',
    problem: null, // CONFIRM with SKK Migas what can be said
    role: 'Software engineer intern: interface, query layer and evaluation.',
    result: 'Details pending client approval.', // CONFIRM with SKK Migas what can be shown
    stack: ['Python', 'LLMs', 'SQL', 'Vue'],
    cover: null,
    links: [],
    year: 2026,
    featured: true,
  }),
  proj({
    slug: 'portal-data-external',
    kind: 'experience',
    experience_id: expAt('Bank Indonesia'),
    title: 'Portal Data External',
    summary: "The front office of Bank Indonesia's external data portal, where outside users reach monetary data.",
    problem: 'External users needed one fast, clear way to find and download published monetary data.',
    role: 'Software engineer intern: built the single-page front office in Vue.',
    result: 'Shipped the front office; earned an extension offer.', // CONFIRM: restate speed figures as before/after
    stack: ['Vue', 'TypeScript', 'REST'],
    cover: '/Assets/Videos/BIMain.mp4',
    links: [],
    year: 2025,
    featured: true,
  }),
  proj({ slug: 'archipel-map', title: 'Archipel Map', summary: 'An interactive map built with Laravel and Vue.', problem: null, role: null, result: null, stack: ['Laravel', 'Vue'], cover: '/Assets/Videos/ArchipelMain.mp4', links: [], year: 2026, featured: false }), // CONFIRM description
  proj({ slug: 'hdb-affordability', title: 'Singapore HDB Affordability Dashboard', summary: 'A dashboard on public housing affordability in Singapore.', problem: null, role: null, result: null, stack: ['Tableau'], cover: null, links: [], year: 2024, featured: false }), // CONFIRM description
  proj({ slug: 'cassava-leaf', title: 'Cassava Leaf Disease Classification', summary: 'An image classification model that detects cassava leaf diseases.', problem: null, role: null, result: null, stack: ['Python', 'TensorFlow'], cover: null, links: [], year: 2024, featured: false }),
  proj({ slug: 'academify', title: 'Academify', summary: 'An education app for teachers and students to manage their learning.', problem: null, role: null, result: null, stack: ['Laravel'], cover: '/Assets/Images/AcademifyMain.png', links: [], year: 2025, featured: false }),
  proj({ slug: 'fruity-froggy', title: 'Fruity Froggy', summary: 'A small game made in 2022, published on itch.io.', problem: null, role: null, result: null, stack: ['Game'], cover: null, links: [], year: 2022, featured: false }),
]

export const posts: Post[] = [
  {
    id: 1,
    slug: 'rebuilding-this-site',
    title: 'Rebuilding this site',
    excerpt: 'Why the portfolio moved from a space theme to a build manual, and what it runs on now.',
    body: `The old site was a space-themed single page. This one reads like a build manual: each project is a figure, each job a changelog entry.

## What it runs on

- **Nuxt** for pages, rendered on the server
- **Supabase** for the database, sign-in and image storage
- A small admin at \`/admin\` for posts, projects and experience

## What stayed

The pixel font, the Minecraft line, and the idea of a journey from creations to experience to contact.

*Edit or delete this post from the admin.*`,
    cover: null,
    tags: ['meta'],
    status: 'published',
    published_at: '2026-12-12',
    project_id: null,
    experience_id: null,
    body_json: null,
  },
]

// From the August 2026 CV. The home toolkit line shows the first 12 by order outside Focus,
// so Focus comes first, then the headline tools (TOP), then the rest in group order.
const TOP = ["Vue", "Nuxt", "React", "Laravel", "Python", "SQL", "PySpark", "Power BI", "Figma", "Framer", "Cypress", "OWASP"]
let s = 0
const sk = (group: string, names: string[]): Skill[] => names.map((name) => ({ id: ++s, name, group, sort: 0 }))

export const skills: Skill[] = [
  ...sk("Focus", ["AI products", "Data engineering", "Full-stack", "UI design"]),
  ...sk("Software engineering", ["Vue", "Nuxt", "React", "Next.js", "Node.js", "Laravel", "REST APIs", "SPA architecture", "Secure coding"]),
  ...sk("Data and BI", ["Python", "SQL", "Pandas", "PySpark", "Scikit-learn", "Pentaho ETL", "Dimensional modelling (Kimball)", "Azure SQL", "Power BI", "Looker Studio", "Tableau"]),
  ...sk("UI/UX", ["Figma", "Framer", "Wireframing", "Prototyping", "Design systems"]),
  ...sk("Testing and security", ["Cypress", "Selenium", "Laravel Dusk", "Jest", "Jenkins", "ESLint", "OWASP"]),
  ...sk("Methods", ["Agile/Scrum", "Extreme Programming", "SDLC", "Root cause analysis", "COBIT"]),
  ...sk("Languages", ["English (IELTS 8.0, C2)", "Indonesian (native)"]),
].map((x, i) => ({ ...x, sort: x.group === 'Focus' ? i + 1 : TOP.includes(x.name) ? TOP.indexOf(x.name) + 10 : 100 + i }))
  .sort((a, b) => a.sort - b.sort)

// From the August 2026 CV. Awards carry only a year (YYYY); certifications a month.
export const certifications: Certification[] = [
  { id: 1, title: "GDE Certification, Associate (Agent Development Engineer)", issuer: "Huawei", date: "2026-12", kind: "certification" },
  { id: 2, title: "PrePosition Competence Certification for Maintenance Service", issuer: "Huawei", date: "2026-11", kind: "certification" },
  { id: 3, title: "Cyber Security Certificate for Service Work", issuer: "Huawei", date: "2026-11", kind: "certification" },
  { id: 4, title: "GDE Certification, Entry Level (Application Orchestrator, Network Assurance and O&M)", issuer: "Huawei", date: "2026-11", kind: "certification" },
  { id: 5, title: "Certified System Analyst", issuer: "BNSP, Indonesian National Professional Certification Board", date: "2025-11", kind: "certification" },
  { id: 6, title: "Student Leadership and Management Training (LKMM basic and intermediate)", issuer: "Indonesian Ministry of Education", date: "2025-02", kind: "certification" },
  { id: 7, title: "IELTS Academic 8.0 of 9.0 (C2, proficient user)", issuer: "IDP", date: "2023-03", kind: "certification" },
  { id: 8, title: "3rd place, Expo Capstone Project FRI, of 265 teams (AKSARA)", issuer: "Telkom University", date: "2026-01", kind: "award" },
  { id: 9, title: "Guest speaker, Telkom Open House", issuer: "Telkom University", date: "2025", kind: "award" },
  { id: 10, title: "Speaker, Training for Trainers 2025", issuer: "Telkom University Education Movement (TEAM)", date: "2025-02", kind: "award" },
  { id: 11, title: "Best Presenter, IISMA Culturise, representing IISMA NTU", issuer: "IISMA", date: "2024", kind: "award" },
  { id: 12, title: "IISMA awardee, one of 40 from Telkom University", issuer: "Indonesian Ministry of Education", date: "2024", kind: "award" },
]

// From the old site's recommendations table
export const recommendations: Recommendation[] = [
  { id: 1, sort: 1, person_name: 'Izzafi A.', title: 'Data Eng.', company: 'TEDxTelkom', person_image: '/Assets/Chat/Ijapi.svg', company_image: '/Assets/Chat/TedXRound.svg', message: 'Versatile full-stack developer and adaptive leader who empowers his team and drives results. Highly self-driven.' },
  { id: 2, sort: 2, person_name: 'Zulfa U.', title: 'Sr. UI/UX Dev.', company: 'Bank Indonesia', person_image: '/Assets/Chat/Zulfa.svg', company_image: '/Assets/Chat/biround.png', message: "Adaptable engineer, quickly learned BI's practices, consistently shipped amazing results. Sociable and dependable." },
  { id: 3, sort: 3, person_name: 'Sheva Z.A', title: 'Content Lead', company: 'TEDxNTU', person_image: '/Assets/Chat/Sheva.svg', company_image: '/Assets/Chat/TedXRound.svg', message: 'Empathetic leader, very communicative and empowers teams with diverse perspectives. Collaborative and growth-oriented.' },
]
