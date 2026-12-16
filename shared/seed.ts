/*
 * Seed content, taken from the CV table in the redesign brief and the old Spacefolio site.
 * The site falls back to this when Supabase is not configured, and `npm run seed:sql`
 * turns it into supabase/seed.sql. Lines marked CONFIRM need a check before going live.
 * Phone number deliberately left out.
 */
import type { Certification, Experience, Post, Profile, Project, Recommendation, Skill, Tag } from './types'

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

const exp = (x: Omit<Experience, 'id' | 'sort' | 'featured' | 'cover' | 'tag_id' | 'tag'> & Partial<Pick<Experience, 'featured' | 'cover' | 'tag_id'>>): Experience => ({ id: ++e, sort: e, featured: false, cover: null, tag_id: null, ...x })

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
const proj = (x: Omit<Project, 'id' | 'sort' | 'images' | 'kind' | 'experience_id' | 'experience' | 'posts'> & { images?: string[]; kind?: Project['kind']; experience_id?: number | null }): Project => ({ id: ++p, sort: p, images: [], kind: 'project', experience_id: null, ...x })

export const projects: Project[] = [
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
