import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import type { Certification, Experience, Tag, Post, Profile, Project, Recommendation, Skill } from '~~/shared/types'
import * as seed from '~~/shared/seed'
import { fillExperienceSlugs, withMedia } from '~~/shared/media'

let client: SupabaseClient | null | undefined

/** Server-side read client. Uses the anon key: RLS only exposes published content. */
function db(): SupabaseClient | null {
  if (client !== undefined) return client
  const { supabaseUrl, supabaseAnonKey } = useRuntimeConfig().public
  client = supabaseUrl && supabaseAnonKey
    ? createClient(supabaseUrl, supabaseAnonKey, { auth: { persistSession: false } })
    : null
  return client
}

export const usingSeed = () => db() === null

/*
 * Fallback: if Supabase is down, slow or paused, serve the last content that loaded
 * successfully (kept in memory), or the bundled seed if nothing has loaded since the
 * server started. The site stays up; it just shows slightly older content.
 */
const TIMEOUT_MS = 5000
const lastGood = new Map<string, unknown>()
let degraded = false
export const isDegraded = () => degraded

async function guarded<T>(key: string, load: (signal: AbortSignal) => PromiseLike<T>, fallback: T): Promise<T> {
  try {
    const value = await load(AbortSignal.timeout(TIMEOUT_MS))
    lastGood.set(key, value)
    degraded = false
    return value
  } catch (err) {
    degraded = true
    console.warn(`[content] ${key}: Supabase unavailable, serving ${lastGood.has(key) ? 'last good copy' : 'seed'}`, (err as Error)?.message)
    return (lastGood.get(key) as T) ?? fallback
  }
}

function rows<T>(table: string, order: string, ascending: boolean, fallback: T[]): Promise<T[]> {
  return guarded(table, async (signal) => {
    const { data, error } = await db()!.from(table).select('*').order(order, { ascending }).abortSignal(signal)
    if (error) throw new Error(error.message)
    return data as T[]
  }, fallback)
}

/** Reads one row so the request counts as database activity (keeps a free project awake). */
export async function ping(): Promise<{ ok: boolean; source: 'supabase' | 'seed'; ms: number }> {
  const t = Date.now()
  if (usingSeed()) return { ok: true, source: 'seed', ms: 0 }
  try {
    const { error } = await db()!.from('profile').select('id').limit(1).abortSignal(AbortSignal.timeout(TIMEOUT_MS))
    return { ok: !error, source: 'supabase', ms: Date.now() - t }
  } catch {
    return { ok: false, source: 'supabase', ms: Date.now() - t }
  }
}

export async function getProfile(): Promise<Profile> {
  if (usingSeed()) return seed.profile
  return guarded('profile', async (signal) => {
    const { data, error } = await db()!.from('profile').select('*').eq('id', 1).abortSignal(signal).maybeSingle()
    if (error) throw new Error(error.message)
    return (data as Profile) ?? seed.profile
  }, seed.profile)
}

export async function getTags(): Promise<Tag[]> {
  if (usingSeed()) return seed.tags
  return rows<Tag>('tags', 'name', true, seed.tags)
}

/*
 * Experiences with their tag (name and colour) attached, a gallery and a slug. A database that
 * hasn't run the pages migration has no media or slug columns: both are made up the same way
 * the migration would, so /experience/<slug> links work either way.
 */
export async function getExperiences(): Promise<Experience[]> {
  const [list, tags] = usingSeed()
    ? [seed.experiences, seed.tags]
    : await Promise.all([rows<Experience>('experiences', 'start', false, seed.experiences), getTags()])
  const byId = new Map(tags.map((t) => [t.id, t]))
  return fillExperienceSlugs(list).map((e) => withMedia({ ...e, tag: e.tag_id ? byId.get(e.tag_id) ?? null : null }))
}

/** Projects with their gallery (and `images` filled from it for older components). */
export async function getProjects(): Promise<Project[]> {
  const list = usingSeed() ? seed.projects : await rows<Project>('projects', 'sort', true, seed.projects)
  return list.map(withMedia)
}

export async function getSkills(): Promise<Skill[]> {
  if (usingSeed()) return seed.skills
  return rows<Skill>('skills', 'sort', true, seed.skills)
}

export async function getCertifications(): Promise<Certification[]> {
  if (usingSeed()) return seed.certifications
  return rows<Certification>('certifications', 'date', false, seed.certifications)
}

export async function getRecommendations(): Promise<Recommendation[]> {
  if (usingSeed()) return seed.recommendations
  return rows<Recommendation>('recommendations', 'sort', true, seed.recommendations)
}

/** Published posts only, newest first. */
export async function getPosts(): Promise<Post[]> {
  const today = new Date().toISOString().slice(0, 10)
  if (usingSeed()) {
    return seed.posts
      .filter((p) => p.status === 'published' && p.published_at && p.published_at <= today)
      .sort((a, b) => (b.published_at ?? '').localeCompare(a.published_at ?? ''))
  }
  return guarded('posts', async (signal) => {
    const { data, error } = await db()!
      .from('posts').select('*')
      .eq('status', 'published').lte('published_at', today)
      .order('published_at', { ascending: false })
      .abortSignal(signal)
    if (error) throw new Error(error.message)
    return data as Post[]
  }, seed.posts.filter((p) => p.status === 'published'))
}
