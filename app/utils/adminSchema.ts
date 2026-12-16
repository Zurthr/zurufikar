export type FieldType = 'text' | 'textarea' | 'markdown' | 'list' | 'links' | 'bool' | 'number' | 'select' | 'month' | 'date' | 'image' | 'images' | 'color' | 'tag' | 'ref'

/** A link to a row in another table, picked from a list */
export interface RefDef {
  table: string
  select: string // columns to read
  order: { col: string; asc: boolean }
  label: (row: Record<string, unknown>) => string
  group?: string // column to group the options by (optgroup)
}

export interface Field {
  key: string
  label: string
  type: FieldType
  options?: string[]
  hint?: string
  required?: boolean
  ref?: RefDef // for type 'ref'
  suggest?: { table: string; col: string } // text field: offer the values already used in this column
}

const EXPERIENCE_REF: RefDef = {
  table: 'experiences', select: 'id, role, organisation, start, "end"', order: { col: 'start', asc: false }, group: 'organisation',
  label: (r) => `${r.role} (${String(r.start).slice(0, 4)}${r.end ? `–${String(r.end).slice(0, 4)}` : '–now'})`,
}
const PROJECT_REF: RefDef = {
  table: 'projects', select: 'id, title, year', order: { col: 'sort', asc: true },
  label: (r) => `${r.title}${r.year ? ` (${r.year})` : ''}`,
}

export interface TableDef {
  table: string
  label: string
  title: string // column shown in the list
  sub?: string // second column in the list
  groupBy?: string // list rows under a heading per value of this column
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
      { key: 'project_id', label: 'About a project', type: 'ref', ref: PROJECT_REF, hint: 'Shows this post on the project page' },
      { key: 'experience_id', label: 'About an experience', type: 'ref', ref: EXPERIENCE_REF, hint: 'Shows this post under the role on the experience page. A post tied to a project already shows under that project\'s role' },
      { key: 'status', label: 'Status', type: 'select', options: ['draft', 'published'] },
      { key: 'published_at', label: 'Publish date', type: 'date', hint: 'Published posts appear from this date' },
    ],
    blank: () => ({ title: '', slug: '', excerpt: '', body: '', cover: null, tags: [], status: 'draft', published_at: new Date().toISOString().slice(0, 10), project_id: null, experience_id: null }),
  },
  {
    table: 'projects', label: 'Projects', title: 'title', sub: 'year', order: { col: 'sort', asc: true },
    toggle: HIGHLIGHT,
    fields: [
      { key: 'title', label: 'Title', type: 'text', required: true },
      { key: 'experience_id', label: 'Built during', type: 'ref', ref: EXPERIENCE_REF, hint: 'Tie it to a role: the project then shows under that role on the experience page, and Highlights labels it with the role' },
      { key: 'kind', label: 'Kind (eyebrow on Highlights)', type: 'select', options: ['project', 'experience'], hint: 'Ignored when tied to a role: that always reads Experience' },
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
      { key: 'rarity', label: 'Rarity on Highlights', type: 'select', options: ['', 'legendary', 'radiant', 'mythic'], hint: 'Legendary is gold, Radiant orange, Mythic light blue. Empty: Legendary for projects, Radiant for experiences' },
      { key: 'kind_label', label: 'Item kind on Highlights', type: 'text', hint: 'The eyebrow word, e.g. Side quest. Empty: Project, or Experience when built during a role' },
      { key: 'sort', label: 'Order', type: 'number' },
    ],
    blank: () => ({ title: '', kind: 'project', slug: '', summary: '', problem: null, role: null, result: null, stack: [], cover: null, images: [], links: [], year: new Date().getFullYear(), featured: false, sort: 100, experience_id: null }),
  },
  {
    table: 'experiences', label: 'Experience', title: 'role', sub: 'start', groupBy: 'organisation', order: { col: 'start', asc: false },
    toggle: HIGHLIGHT,
    fields: [
      { key: 'role', label: 'Role', type: 'text', required: true },
      { key: 'organisation', label: 'Organisation', type: 'text', required: true, suggest: { table: 'experiences', col: 'organisation' }, hint: 'Pick an existing one to group this role under it, like LinkedIn. Spell it exactly the same' },
      { key: 'tag_id', label: 'Tag', type: 'tag', hint: 'Internship, Contract… Pick one, or make a new one with its colour' },
      { key: 'location', label: 'Location', type: 'text' },
      { key: 'mode', label: 'Mode', type: 'select', options: ['', 'onsite', 'remote', 'hybrid'] },
      { key: 'start', label: 'Start', type: 'month', required: true },
      { key: 'end', label: 'End', type: 'month', hint: 'Leave empty for present' },
      { key: 'bullets', label: 'Bullets', type: 'list', hint: 'One per line. The first one is the short description on Highlights' },
      { key: 'featured', label: 'Highlight (shares the five slots with projects)', type: 'bool' },
      { key: 'rarity', label: 'Rarity on Highlights', type: 'select', options: ['', 'legendary', 'radiant', 'mythic'], hint: 'Legendary is gold, Radiant orange, Mythic light blue. Empty: Legendary for projects, Radiant for experiences' },
      { key: 'kind_label', label: 'Item kind on Highlights', type: 'text', hint: 'The eyebrow word. Empty: Experience' },
      { key: 'cover', label: 'Cover for Highlights (image or .mp4)', type: 'image' },
      { key: 'images', label: 'Photos', type: 'images', hint: 'They push up as windows from the bottom of /experience while this role is on screen' },
      { key: 'sort', label: 'Order', type: 'number' },
    ],
    blank: () => ({ role: '', organisation: '', location: '', mode: 'onsite', start: '', end: null, bullets: [], tag_id: null, featured: false, cover: null, images: [], sort: 0 }),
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
      { key: 'sort', label: 'Order', type: 'number', hint: 'Lowest first. The first 12 outside Focus make up the home toolkit line' },
    ],
    blank: () => ({ name: '', group: 'Software engineering', sort: 100 }),
  },
  {
    table: 'certifications', label: 'Certifications', title: 'title', sub: 'issuer', order: { col: 'date', asc: false },
    fields: [
      { key: 'title', label: 'Title', type: 'text', required: true },
      { key: 'issuer', label: 'Issuer', type: 'text', required: true },
      { key: 'date', label: 'Date', type: 'text', hint: 'YYYY-MM, or just YYYY for an award with no month' },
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
