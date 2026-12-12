import type { Certification, Experience, Post, Profile, Project, Skill } from '~~/shared/types'

export interface SitePayload {
  profile: Profile
  experiences: Experience[]
  projects: Project[]
  skills: Skill[]
  certifications: Certification[]
  posts: Omit<Post, 'body'>[]
  usingSeed: boolean
}

export const useSite = () => useFetch<SitePayload>('/api/site', { key: 'site' })
