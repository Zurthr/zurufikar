export default defineEventHandler(async () => (await getLinked()).posts.map(({ body, ...p }) => p))
