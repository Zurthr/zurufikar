export default defineEventHandler(async () => (await getPosts()).map(({ body, ...p }) => p))
