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

/** One picture or clip in a gallery, in display order */
export interface MediaItem {
  src: string
  thumb?: string | null // a smaller copy (about 640px wide) made on upload, for grids and strips
  alt: string // read aloud by screen readers; empty only for pure decoration
  caption: string | null // shown under it on the page and in the lightbox
  w: number | null // natural size in pixels, so the page keeps its space while it loads
  h: number | null
  kind: 'image' | 'video'
  frame?: Frame | null // how it sits on the page; empty = auto
}
/** auto: a thin border, padded when its slot is a different shape · window: a title bar on top, for screenshots ·
 *  mat: always padded on a card, for odd shapes · bleed: no border, filling its slot */
export type Frame = 'auto' | 'window' | 'mat' | 'bleed'

/** A page body from the block editor: a TipTap (ProseMirror) document */
export interface PageDoc {
  type: 'doc'
  content?: unknown[]
}

/** What every writable page has on top of its own fields */
export interface PageFields {
  body_json?: PageDoc | null // set: the page body; empty: a post falls back to its Markdown body
  icon?: string | null // an emoji or short glyph by the title
  cover_pos?: number | null // the cover's vertical focus, 0–100 (empty: centred)
  updated_at?: string // kept by the database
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

export interface Experience extends PageFields {
  id: number
  slug: string // /experience/<slug>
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
  media: MediaItem[] // photos and clips, with alt text and captions
  images?: string[] // older form of media: the URLs only, filled in by the server from media
  sort: number
  // filled in by the server: work and writing tied to this role
  has_page?: boolean // it has more than the timeline shows (a body or photos): /experience/<slug> is linked
  projects?: ProjectRef[]
  posts?: PostRef[]
}

/** Short forms used where one piece of content points at another */
export interface ExperienceRef {
  id: number
  slug: string
  role: string
  organisation: string
  start: string
  end: string | null
  tag: Tag | null
  has_page?: boolean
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

export interface Project extends PageFields {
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
  demo_url?: string | null // the preview player's Interactive mode: a page shown in a frame
  preview_video?: string | null // its Video mode: .mp4/.webm, YouTube or Vimeo (else a video cover or gallery clip)
  media: MediaItem[] // the gallery, with alt text and captions
  images: string[] // older form of media: the URLs only, filled in by the server from media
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

export interface Post extends PageFields {
  id: number
  slug: string
  title: string
  excerpt: string
  body: string // Markdown; used when body_json is empty (posts written before the block editor)
  cover: string | null
  tags: string[]
  status: PostStatus
  published_at: string | null // ISO date
  project_id: number | null // optional: the project this post is about
  experience_id: number | null // optional: the role this post is about
  seo_title?: string | null // search and social overrides; empty = title, excerpt, cover
  seo_description?: string | null
  og_image?: string | null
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
