export type FieldType = 'text' | 'textarea' | 'markdown' | 'list' | 'links' | 'bool' | 'number' | 'select' | 'month' | 'date' | 'image' | 'images' | 'color' | 'tag'

export interface Field {
  key: string
  label: string
  type: FieldType
  options?: string[]
  hint?: string
  required?: boolean
}

export interface TableDef {
  table: string
  label: string
  title: string // column shown in the list
  sub?: string // second column in the list
  order: { col: string; asc: boolean }
  single?: boolean // one row only (profile)
  swatch?: string // colour column shown as a chip in the list
  toggle?: { key: string; label: string; max?: number; shared?: string[] } // a checkbox at the front of each list row; max counts across `shared` tables
  fields: Field[]
  blank: () => Record<string, unknown>
}

/** Highlights: five slots shared by projects and experiences */
const HIGHLIGHT = { key: 'featured', label: 'Highlight', max: 5, shared: ['projects', 'experiences'] }

/** Tag colours that sit well on the dark site; any other colour can be picked too */
export const TAG_COLORS = ['#ff6b2c', '#f5c542', '#3ecf8e', '#4fa3ff', '#b38cff', '#ff6fae', '#9aa7b2']

export const tables: TableDef[] = [
  {
    table: 'posts', label: 'Posts', title: 'title', sub: 'status', order: { col: 'published_at', asc: false },
    fields: [
      { key: 'title', label: 'Title', type: 'text', required: true },
      { key: 'slug', label: 'Slug', type: 'text', required: true, hint: 'Lowercase words and hyphens; becomes /blog/slug' },
      { key: 'excerpt', label: 'Excerpt', type: 'textarea', hint: 'One or two sentences for cards, RSS and social previews' },
      { key: 'body', label: 'Body', type: 'markdown' },
      { key: 'cover', label: 'Cover image', type: 'image' },
      { key: 'tags', label: 'Tags', type: 'list', hint: 'One per line' },
      { key: 'status', label: 'Status', type: 'select', options: ['draft', 'published'] },
      { key: 'published_at', label: 'Publish date', type: 'date', hint: 'Published posts appear from this date' },
    ],
    blank: () => ({ title: '', slug: '', excerpt: '', body: '', cover: null, tags: [], status: 'draft', published_at: new Date().toISOString().slice(0, 10) }),
  },
  {
    table: 'projects', label: 'Projects', title: 'title', sub: 'year', order: { col: 'sort', asc: true },
    toggle: HIGHLIGHT,
    fields: [
      { key: 'title', label: 'Title', type: 'text', required: true },
      { key: 'kind', label: 'Kind (eyebrow on Highlights)', type: 'select', options: ['project', 'experience'] },
      { key: 'slug', label: 'Slug', type: 'text', required: true, hint: 'Becomes /work/slug' },
      { key: 'summary', label: 'Summary', type: 'textarea', required: true },
      { key: 'problem', label: 'Problem', type: 'textarea' },
      { key: 'role', label: 'My role', type: 'textarea' },
      { key: 'result', label: 'Result', type: 'textarea' },
      { key: 'stack', label: 'Stack', type: 'list', hint: 'One per line' },
      { key: 'cover', label: 'Cover (image or .mp4)', type: 'image' },
      { key: 'images', label: 'Gallery', type: 'images' },
      { key: 'links', label: 'Links', type: 'links', hint: 'One per line: Label | https://…' },
      { key: 'year', label: 'Year', type: 'number' },
      { key: 'featured', label: 'Highlight (five slots, shared with experiences; the first three projects also stand in the hero)', type: 'bool' },
      { key: 'sort', label: 'Order', type: 'number' },
    ],
    blank: () => ({ title: '', kind: 'project', slug: '', summary: '', problem: null, role: null, result: null, stack: [], cover: null, images: [], links: [], year: new Date().getFullYear(), featured: false, sort: 100 }),
  },
  {
    table: 'experiences', label: 'Experience', title: 'role', sub: 'organisation', order: { col: 'start', asc: false },
    toggle: HIGHLIGHT,
    fields: [
      { key: 'role', label: 'Role', type: 'text', required: true },
      { key: 'organisation', label: 'Organisation', type: 'text', required: true },
      { key: 'tag_id', label: 'Tag', type: 'tag', hint: 'Internship, Contract… Pick one, or make a new one with its colour' },
      { key: 'location', label: 'Location', type: 'text' },
      { key: 'mode', label: 'Mode', type: 'select', options: ['', 'onsite', 'remote', 'hybrid'] },
      { key: 'start', label: 'Start', type: 'month', required: true },
      { key: 'end', label: 'End', type: 'month', hint: 'Leave empty for present' },
      { key: 'bullets', label: 'Bullets', type: 'list', hint: 'One per line. The first one is the short description on Highlights' },
      { key: 'featured', label: 'Highlight (shares the five slots with projects)', type: 'bool' },
      { key: 'cover', label: 'Cover for Highlights (image or .mp4)', type: 'image' },
      { key: 'sort', label: 'Order', type: 'number' },
    ],
    blank: () => ({ role: '', organisation: '', location: '', mode: 'onsite', start: '', end: null, bullets: [], tag_id: null, featured: false, cover: null, sort: 0 }),
  },
  {
    table: 'tags', label: 'Tags', title: 'name', order: { col: 'name', asc: true }, swatch: 'color',
    fields: [
      { key: 'name', label: 'Name', type: 'text', required: true, hint: 'Shown on experiences, e.g. Internship' },
      { key: 'color', label: 'Colour', type: 'color', required: true },
    ],
    blank: () => ({ name: '', color: '#ff6b2c' }),
  },
  {
    table: 'skills', label: 'Skills', title: 'name', sub: 'group', order: { col: 'sort', asc: true },
    fields: [
      { key: 'name', label: 'Name', type: 'text', required: true },
      { key: 'group', label: 'Group', type: 'text', required: true, hint: '"Focus" is hidden from the home toolkit line' },
      { key: 'sort', label: 'Order', type: 'number' },
    ],
    blank: () => ({ name: '', group: 'Tools', sort: 100 }),
  },
  {
    table: 'certifications', label: 'Certifications', title: 'title', sub: 'issuer', order: { col: 'date', asc: false },
    fields: [
      { key: 'title', label: 'Title', type: 'text', required: true },
      { key: 'issuer', label: 'Issuer', type: 'text', required: true },
      { key: 'date', label: 'Date', type: 'month' },
      { key: 'kind', label: 'Kind', type: 'select', options: ['certification', 'award'] },
    ],
    blank: () => ({ title: '', issuer: '', date: null, kind: 'certification' }),
  },
  {
    table: 'recommendations', label: 'Recommendations', title: 'person_name', sub: 'company', order: { col: 'sort', asc: true },
    fields: [
      { key: 'person_name', label: 'Name', type: 'text', required: true },
      { key: 'title', label: 'Their title', type: 'text', required: true },
      { key: 'company', label: 'Company', type: 'text', required: true },
      { key: 'message', label: 'Quote', type: 'textarea', required: true, hint: 'Keep it under about 130 characters so it fits the box' },
      { key: 'person_image', label: 'Photo', type: 'image' },
      { key: 'company_image', label: 'Company logo', type: 'image' },
      { key: 'sort', label: 'Order', type: 'number' },
    ],
    blank: () => ({ person_name: '', title: '', company: '', message: '', person_image: null, company_image: null, sort: 100 }),
  },
  {
    table: 'profile', label: 'Profile', title: 'name', order: { col: 'id', asc: true }, single: true,
    fields: [
      { key: 'name', label: 'Name', type: 'text', required: true },
      { key: 'headline', label: 'Hero tagline', type: 'text', hint: 'Rotating slots in [brackets], options split by |, e.g. Looking to [optimize|automate] [complex solutions|repetitive workflows] with [simple work]. Slots change together.' },
      { key: 'role', label: 'Role', type: 'text' },
      { key: 'location', label: 'Location', type: 'text' },
      { key: 'minecraft_line', label: 'Hero eyebrow (Minecraft line)', type: 'textarea' },
      { key: 'bio', label: 'Bio', type: 'textarea' },
      { key: 'email', label: 'Public email', type: 'text' },
      { key: 'links', label: 'Links', type: 'links', hint: 'One per line: Label | https://…' },
      { key: 'cv_url', label: 'CV file', type: 'image', hint: 'Upload a PDF' },
    ],
    blank: () => ({ id: 1 }),
  },
]
