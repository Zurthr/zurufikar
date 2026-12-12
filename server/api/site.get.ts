// Everything the home page and shared chrome need, in one request.
export default defineEventHandler(async () => {
  const [profile, experiences, projects, skills, certifications, recommendations, posts] = await Promise.all([
    getProfile(), getExperiences(), getProjects(), getSkills(), getCertifications(), getRecommendations(), getPosts(),
  ])
  return { profile, experiences, projects, skills, certifications, recommendations, posts: posts.slice(0, 3).map(({ body, ...p }) => p), usingSeed: usingSeed() }
})
