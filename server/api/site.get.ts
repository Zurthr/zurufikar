// Everything the home page and shared chrome need, in one request.
export default defineEventHandler(async () => {
  const [profile, { experiences, projects, posts }, skills, certifications, recommendations] = await Promise.all([
    getProfile(), getLinked(), getSkills(), getCertifications(), getRecommendations(),
  ])
  return { profile, experiences, projects, skills, certifications, recommendations, posts: posts.slice(0, 3).map(({ body, ...p }) => p), usingSeed: usingSeed() }
})
