// Everything the home page and shared chrome need, in one request. Page bodies stay out:
// each page loads its own.
export default defineEventHandler(async () => {
  const [profile, { experiences, projects, posts }, skills, certifications, recommendations] = await Promise.all([
    getProfile(), getLinked(), getSkills(), getCertifications(), getRecommendations(),
  ])
  return {
    profile,
    experiences: experiences.map(({ body_json, ...e }) => e),
    projects: projects.map(({ body_json, ...p }) => p),
    skills,
    certifications,
    recommendations,
    posts: posts.slice(0, 3).map(({ body, body_json, ...p }) => p),
    usingSeed: usingSeed(),
  }
})
