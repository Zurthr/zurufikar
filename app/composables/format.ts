const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

/** '2026-10' -> 'Oct 2026' */
export const fmtMonth = (ym: string | null) => {
  if (!ym) return 'Present'
  const [y, m] = ym.split('-')
  if (!m) return y! // year only
  return `${MONTHS[Number(m) - 1]} ${y}`
}

/** '2026-12-12' -> '12 Dec 2026' */
export const fmtDate = (d: string | null) => {
  if (!d) return ''
  const [y, m, day] = d.slice(0, 10).split('-')
  return `${Number(day)} ${MONTHS[Number(m) - 1]} ${y}`
}

/** Whole months between two YYYY-MM values, inclusive; end null = now. */
export const spanMonths = (start: string, end: string | null) => {
  const [sy, sm] = start.split('-').map(Number)
  const now = new Date()
  const [ey, em] = end ? end.split('-').map(Number) : [now.getFullYear(), now.getMonth() + 1]
  const n = (ey - sy) * 12 + (em - sm) + 1
  return n >= 12 ? `${Math.floor(n / 12)} yr${n % 12 ? ` ${n % 12} mo` : ''}` : `${n} mo`
}

export const pad2 = (n: number) => String(n).padStart(2, '0')

export const isVideo = (src: string | null | undefined) => !!src && /\.(mp4|webm)$/i.test(src)

/** 'onsite' -> 'Onsite' */
export const capitalize = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)
