export interface Link {
  label: string
  url: string
}

export interface Profile {
  name: string
  headline: string // the hero line; wrap the accent word in *asterisks*
  role: string
  location: string
  bio: string
  minecraft_line: string
  email: string | null
  links: Link[]
  cv_url: string | null
  theme?: string // colour palette id: built in (shared/palettes.ts) or one added in the admin
  palettes?: unknown // palettes added in the admin: [{ id, name, colors }]
}

export type WorkMode = 'onsite' | 'remote' | 'hybrid'

/** Rarity of a highlighted piece on the Highlights inventory: sets its colour */
export type Rarity = 'legendary' | 'radiant' | 'mythic'

/** A coloured label for an experience: Internship, Contract, Management trainee… */
export interface Tag {
  id: number
  name: string
  color: string // #rrggbb
}

export interface Experience {
  id: number
  role: string
  organisation: string
  location: string | null
  mode: WorkMode | null
  start: string // YYYY-MM
  end: string | null // YYYY-MM, null = present
  bullets: string[]
  tag_id: number | null
  tag?: Tag | null // filled in by the server from tag_id
  featured: boolean // shown in the Highlights showcase
  rarity?: Rarity | null // Highlights colour; empty = the default for its kind
  kind_label?: string | null // Highlights eyebrow instead of "Experience"
  cover: string | null // optional image or .mp4 for the showcase
  images?: string[] // photos, shown in the tab drawer on /experience
  sort: number
  // filled in by the server: work and writing tied to this role
  projects?: ProjectRef[]
  posts?: PostRef[]
}

/** Short forms used where one piece of content points at another */
export interface ExperienceRef {
  id: number
  role: string
  organisation: string
  start: string
  end: string | null
  tag: Tag | null
}
export interface ProjectRef {
  id: number
  slug: string
  title: string
  summary: string
  cover: string | null
  stack: string[]
  year: number | null
  featured: boolean
}
export interface PostRef {
  id: number
  slug: string
  title: string
  published_at: string | null
}

export type ProjectKind = 'project' | 'experience'

export interface Project {
  id: number
  slug: string
  kind: ProjectKind // eyebrow on the Highlights showcase
  title: string
  summary: string
  problem: string | null
  role: string | null
  result: string | null
  stack: string[]
  cover: string | null // image or .mp4 under /public or a storage URL
  images: string[]
  links: Link[]
  year: number | null
  featured: boolean
  rarity?: Rarity | null // Highlights colour; empty = the default for its kind
  kind_label?: string | null // Highlights eyebrow instead of "Project" / "Experience"
  sort: number
  experience_id: number | null // the role this was built in
  // filled in by the server
  experience?: ExperienceRef | null
  posts?: PostRef[]
}

export type PostStatus = 'draft' | 'published'

export interface Post {
  id: number
  slug: string
  title: string
  excerpt: string
  body: string // Markdown
  cover: string | null
  tags: string[]
  status: PostStatus
  published_at: string | null // ISO date
  project_id: number | null // optional: the project this post is about
  experience_id: number | null // optional: the role this post is about
  // filled in by the server
  project?: { slug: string; title: string } | null
  experience?: ExperienceRef | null
}

export interface Skill {
  id: number
  name: string
  group: string
  sort: number
}

export interface Certification {
  id: number
  title: string
  issuer: string
  date: string | null // YYYY-MM, or YYYY when only the year is known
  kind: 'certification' | 'award'
}

export interface Recommendation {
  id: number
  person_name: string
  title: string
  company: string
  message: string
  person_image: string | null
  company_image: string | null
  sort: number
}

export interface SiteContent {
  profile: Profile
  experiences: Experience[]
  projects: Project[]
  skills: Skill[]
  certifications: Certification[]
  recommendations: Recommendation[]
}
