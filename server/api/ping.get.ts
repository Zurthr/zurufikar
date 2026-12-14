// Keep-alive for the Hostinger cron job: reads one database row, so a free Supabase
// project never sits idle long enough to pause. 503 when the database didn't answer.
export default defineEventHandler(async (event) => {
  setHeader(event, 'cache-control', 'no-store')
  const result = await ping()
  if (!result.ok) setResponseStatus(event, 503)
  return result
})
