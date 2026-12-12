import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import type { Certification, Experience, Post, Profile, Project, Recommendation, Skill } from '~~/shared/types'
import * as seed from '~~/shared/seed'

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

async function rows<T>(table: string, order: string, ascending = true): Promise<T[]> {
  const { data, error } = await db()!.from(table).select('*').order(order, { ascending })
  if (error) throw createError({ statusCode: 500, statusMessage: `Could not load ${table}` })
  return data as T[]
}

export async function getProfile(): Promise<Profile> {
  if (usingSeed()) return seed.profile
  const { data } = await db()!.from('profile').select('*').eq('id', 1).maybeSingle()
  return (data as Profile) ?? seed.profile
}

export async function getExperiences(): Promise<Experience[]> {
  if (usingSeed()) return seed.experiences
  return rows<Experience>('experiences', 'start', false)
}

export async function getProjects(): Promise<Project[]> {
  if (usingSeed()) return seed.projects
  return rows<Project>('projects', 'sort')
}

export async function getSkills(): Promise<Skill[]> {
  if (usingSeed()) return seed.skills
  return rows<Skill>('skills', 'sort')
}

export async function getCertifications(): Promise<Certification[]> {
  if (usingSeed()) return seed.certifications
  return rows<Certification>('certifications', 'date', false)
}

export async function getRecommendations(): Promise<Recommendation[]> {
  if (usingSeed()) return seed.recommendations
  return rows<Recommendation>('recommendations', 'sort')
}

/** Published posts only, newest first. */
export async function getPosts(): Promise<Post[]> {
  const today = new Date().toISOString().slice(0, 10)
  if (usingSeed()) {
    return seed.posts
      .filter((p) => p.status === 'published' && p.published_at && p.published_at <= today)
      .sort((a, b) => (b.published_at ?? '').localeCompare(a.published_at ?? ''))
  }
  const { data, error } = await db()!
    .from('posts').select('*')
    .eq('status', 'published').lte('published_at', today)
    .order('published_at', { ascending: false })
  if (error) throw createError({ statusCode: 500, statusMessage: 'Could not load posts' })
  return data as Post[]
}
