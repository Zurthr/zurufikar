/*
 * Seed content, taken from the CV table in the redesign brief and the old Spacefolio site.
 * The site falls back to this when Supabase is not configured, and `npm run seed:sql`
 * turns it into supabase/seed.sql. Lines marked CONFIRM need a check before going live.
 * Phone number deliberately left out.
 */
import type { Certification, Experience, Post, Profile, Project, Recommendation, Skill, Tag } from './types'

export const profile: Profile = {
  name: 'Zur',
  headline: 'Looking to [optimize|automate|untangle|ship|scale] [complex solutions|repetitive workflows|messy data|smart AI products|data pipelines] with [simple work].',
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
  exp({ role: 'AI Ops and Data Engineer', tag_id: TAG.trainee, organisation: 'Huawei', location: 'Jakarta', mode: 'onsite', start: '2026-10', end: null, bullets: [] }),
  exp({ role: 'Quality Assurance Engineer', tag_id: TAG.contract, organisation: 'FWD Insurance SG', location: 'Singapore', mode: 'remote', start: '2026-08', end: '2026-10', bullets: [] }),
  exp({ role: 'Software Engineer', tag_id: TAG.intern, organisation: 'Turkish Aerospace', location: 'Ankara', mode: 'onsite', start: '2026-06', end: '2026-07', bullets: [] }), // CONFIRM: overlaps SKK Migas; what can be named
  exp({ role: 'Software Engineer', tag_id: TAG.intern, organisation: 'SKK Migas', location: 'Jakarta', mode: 'hybrid', start: '2026-03', end: '2026-07', bullets: ['Built a natural language interface for querying operational analytics.'] }), // CONFIRM: wording allowed
  exp({ role: 'Lead Coordinator, data warehouse, BI and data mining', tag_id: TAG.partTime, organisation: 'DASPRO Laboratory', location: 'Bandung', mode: 'onsite', start: '2025-03', end: '2026-07', bullets: ['Led the Data Mining practicum for over 900 students at Telkom University, coordinating with lecturers, laboratories and the dean of FRI.'] }),
  exp({ role: 'Software Engineer', tag_id: TAG.intern, organisation: 'Bank Indonesia', location: 'Jakarta', mode: 'onsite', start: '2025-07', end: '2025-09', bullets: ["Built the front office of Portal Data External as a Vue single-page app, in the Data and Innovation Department.", 'Earned extension offers and the best participant award at a design thinking event.'] }),
  exp({ role: 'President', tag_id: TAG.org, organisation: 'Student English Society, Telkom University', location: 'Bandung', mode: 'onsite', start: '2024-12', end: '2025-11', bullets: ['Led a full rebrand of the society and the build of its own website.'] }),
  exp({ role: 'Talent Management Team Lead', tag_id: TAG.org, organisation: 'AIESEC in NTU', location: 'Singapore', mode: 'onsite', start: '2024-08', end: '2025-01', bullets: ['Ran weekly local committee meetings and worked with outgoing exchange to reach 200+ NTU exchange participants.'] }),
  exp({ role: 'IISMA Student Representative', tag_id: TAG.org, organisation: 'NTU', location: 'Singapore', mode: 'onsite', start: '2024-03', end: '2025-01', bullets: ["Led the NTU IISMA awardees, coordinating with the ministry's IISMA office, GEM NTU and the Indonesian Embassy in Singapore."] }),
]

let p = 0
const proj = (x: Omit<Project, 'id' | 'sort' | 'images' | 'kind'> & { images?: string[]; kind?: Project['kind'] }): Project => ({ id: ++p, sort: p, images: [], kind: 'project', ...x })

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
  },
]

let s = 0
const sk = (group: string, names: string[]): Skill[] => names.map((name) => ({ id: ++s, name, group, sort: s }))

export const skills: Skill[] = [
  ...sk('Focus', ['AI products', 'Data engineering', 'Full-stack', 'UI design']),
  ...sk('Tools', ['Vue', 'Nuxt', 'Laravel', 'React', 'Python', 'SQL', 'Tableau', 'Framer']),
]

// CONFIRM: add from the CV
export const certifications: Certification[] = []

// From the old site's recommendations table
export const recommendations: Recommendation[] = [
  { id: 1, sort: 1, person_name: 'Izzafi A.', title: 'Data Eng.', company: 'TEDxTelkom', person_image: '/Assets/Chat/Ijapi.svg', company_image: '/Assets/Chat/TedXRound.svg', message: 'Versatile full-stack developer and adaptive leader who empowers his team and drives results. Highly self-driven.' },
  { id: 2, sort: 2, person_name: 'Zulfa U.', title: 'Sr. UI/UX Dev.', company: 'Bank Indonesia', person_image: '/Assets/Chat/Zulfa.svg', company_image: '/Assets/Chat/biround.png', message: "Adaptable engineer, quickly learned BI's practices, consistently shipped amazing results. Sociable and dependable." },
  { id: 3, sort: 3, person_name: 'Sheva Z.A', title: 'Content Lead', company: 'TEDxNTU', person_image: '/Assets/Chat/Sheva.svg', company_image: '/Assets/Chat/TedXRound.svg', message: 'Empathetic leader, very communicative and empowers teams with diverse perspectives. Collaborative and growth-oriented.' },
]
