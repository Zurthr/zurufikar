export default defineEventHandler(async () => (await getLinked()).experiences.map(({ body_json, ...e }) => e))
