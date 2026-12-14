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
}

export type WorkMode = 'onsite' | 'remote' | 'hybrid'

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
  cover: string | null // optional image or .mp4 for the showcase
  sort: number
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
  sort: number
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
  date: string | null // YYYY-MM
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
