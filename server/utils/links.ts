import type { Experience, ExperienceRef, Post, PostRef, Project, ProjectRef } from '~~/shared/types'
import { docIsEmpty } from '~~/shared/pageDoc'

/*
 * Ties content together: a project can name the role it was built in, and a post can
 * name a project and/or a role. This fills in both directions so each page can show
 * the others. Columns may be missing on a database that hasn't run the links migration,
 * so every id is read with `?? null`.
 */

/** A role gets its own page when it has more than the timeline shows: a body or photos */
export const hasPage = (e: Experience) => !docIsEmpty(e.body_json) || (e.media?.length ?? 0) > 0
const expRef = (e: Experience): ExperienceRef => ({ id: e.id, slug: e.slug, role: e.role, organisation: e.organisation, start: e.start, end: e.end, tag: e.tag ?? null, has_page: hasPage(e) })
const projRef = (p: Project): ProjectRef => ({ id: p.id, slug: p.slug, title: p.title, summary: p.summary, cover: p.cover, stack: p.stack, year: p.year, featured: p.featured })
const postRef = (p: Post): PostRef => ({ id: p.id, slug: p.slug, title: p.title, published_at: p.published_at })

export function linkContent(experiences: Experience[], projects: Project[], posts: Post[]) {
  const expById = new Map(experiences.map((e) => [e.id, e]))
  const projById = new Map(projects.map((p) => [p.id, p]))

  const linkedPosts = posts.map((p) => {
    const project = projById.get(p.project_id ?? -1)
    // a post about a project also belongs to that project's role, unless it names its own
    const exp = expById.get(p.experience_id ?? project?.experience_id ?? -1)
    return {
      ...p,
      project_id: p.project_id ?? null,
      experience_id: p.experience_id ?? null,
      project: project ? { slug: project.slug, title: project.title } : null,
      experience: exp ? expRef(exp) : null,
    }
  })

  const linkedProjects = projects.map((p) => {
    const exp = expById.get(p.experience_id ?? -1)
    return {
      ...p,
      experience_id: p.experience_id ?? null,
      experience: exp ? expRef(exp) : null,
      posts: linkedPosts.filter((x) => x.project_id === p.id).map(postRef),
    }
  })

  const linkedExperiences = experiences.map((e) => ({
    ...e,
    has_page: hasPage(e),
    projects: linkedProjects.filter((p) => p.experience_id === e.id).map(projRef),
    posts: linkedPosts.filter((x) => x.experience?.id === e.id).map(postRef),
  }))

  return { experiences: linkedExperiences, projects: linkedProjects, posts: linkedPosts }
}

/** Everything, read once and linked. */
export async function getLinked() {
  const [experiences, projects, posts] = await Promise.all([getExperiences(), getProjects(), getPosts()])
  return linkContent(experiences, projects, posts)
}
