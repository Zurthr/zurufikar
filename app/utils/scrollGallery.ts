/*
 * Scroll-driven gallery ("scroll" layout). Markup, the same from MediaGallery.vue and from post bodies
 * (shared/pageDoc.ts):
 *
 *   .sj                      the runway: made as tall as the sideways distance
 *     .sj-pin                holds the screen (sticky) while you scroll through the runway
 *       .sj-track            the pictures in a row, moved sideways as you scroll down
 *         .sj-item[data-r]   one picture; data-r is its width ÷ height; data-cap its caption
 *       .sj-bar              position (01 / 05), a progress line, the current caption
 *
 * Only on wide screens without reduced motion; elsewhere the track is an ordinary swipe row. The page
 * scrolls normally the whole time (nothing hijacks the wheel), so keyboard and screen readers keep
 * working; tabbing to a picture scrolls the page to show it.
 */
const WIDE = '(min-width: 52rem) and (prefers-reduced-motion: no-preference)'
const BAR = 24 // a window frame's title bar, px (1.5rem)
const MAT = 16 // a mat's padding here, px (set in page.css)

export function attachScrollGallery(root: HTMLElement): () => void {
  const pinEl = root.querySelector<HTMLElement>('.sj-pin')
  const trackEl = root.querySelector<HTMLElement>('.sj-track')
  if (!pinEl || !trackEl) return () => {}
  const pin: HTMLElement = pinEl
  const track: HTMLElement = trackEl
  const items = [...track.querySelectorAll<HTMLElement>('.sj-item')]
  const count = root.querySelector<HTMLElement>('.sj-count')
  const fill = root.querySelector<HTMLElement>('.sj-fill')
  const cap = root.querySelector<HTMLElement>('.sj-cap')
  const bar = root.querySelector<HTMLElement>('.sj-bar')
  const mq = matchMedia(WIDE)
  const pad2 = (n: number) => String(n).padStart(2, '0')
  let maxX = 0
  let active = -1

  function reset() {
    root.classList.remove('is-jacked')
    // only what layout() sets: items keep their own --r
    root.style.height = ''
    pin.style.width = pin.style.marginLeft = ''
    track.style.paddingInline = track.style.transform = ''
    if (bar) bar.style.paddingInline = ''
    for (const el of items) el.style.width = el.style.height = ''
    active = -1
  }

  function layout() {
    reset()
    if (!mq.matches || !items.length) return
    root.classList.add('is-jacked')
    const vw = document.documentElement.clientWidth
    const left = root.getBoundingClientRect().left
    // the pin spans the whole window; the first picture starts where the text column does
    pin.style.width = `${vw}px`
    pin.style.marginLeft = `${-left}px`
    track.style.paddingInline = `${Math.max(16, left)}px`
    if (bar) bar.style.paddingInline = `${Math.max(16, left)}px`
    const h = track.clientHeight
    const widest = vw * 0.72 // no picture wider than this: very wide ones get shorter instead
    for (const el of items) {
      const r = Number(el.dataset.r) || 4 / 3
      const bar = el.querySelector('.fr-bar') ? BAR : 0
      const pad = el.querySelector('.fr--contain') ? MAT * 2 : 0 // a mat goes around the picture
      const extra = 2 + pad // borders and mat, across and down
      const w = Math.min((h - bar - extra) * r + extra, widest)
      el.style.width = `${Math.round(w)}px`
      el.style.height = `${Math.round((w - extra) / r + extra + bar)}px`
    }
    maxX = Math.max(0, track.scrollWidth - vw)
    root.style.height = `${pin.offsetHeight + maxX}px`
    update()
  }

  function progress() {
    const top = parseFloat(getComputedStyle(pin).top) || 0
    const travel = root.offsetHeight - pin.offsetHeight
    return travel > 0 ? Math.min(1, Math.max(0, (top - root.getBoundingClientRect().top) / travel)) : 0
  }

  function update() {
    if (!root.classList.contains('is-jacked')) return
    const p = progress()
    const x = p * maxX
    track.style.transform = `translate3d(${-x}px, 0, 0)`
    if (fill) fill.style.width = `${p * 100}%`
    // the current picture is the one nearest a point that slides from the first picture's start to the
    // last one's end, so both ends of the row get their turn
    const pad = parseFloat(track.style.paddingLeft) || 0
    const mid = x + pad + p * (document.documentElement.clientWidth - 2 * pad)
    let k = 0
    let best = Infinity
    items.forEach((el, i) => {
      const d = Math.abs(el.offsetLeft + el.offsetWidth / 2 - mid)
      if (d < best) { best = d; k = i }
    })
    if (k !== active) {
      active = k
      if (count) count.textContent = `${pad2(k + 1)} / ${pad2(items.length)}`
      if (cap) cap.textContent = items[k]?.dataset.cap ?? ''
      items.forEach((el, i) => el.classList.toggle('is-current', i === k))
    }
  }
  // straight on each scroll event, like useScrollSteps: a few reads, and it works where frames are throttled
  const onScroll = () => update()

  // tabbing to a picture: scroll the page to where that picture sits in the middle
  function onFocus(e: FocusEvent) {
    if (!root.classList.contains('is-jacked')) return
    const el = (e.target as HTMLElement).closest<HTMLElement>('.sj-item')
    if (!el || !maxX) return
    const vw = document.documentElement.clientWidth
    const x = Math.min(maxX, Math.max(0, el.offsetLeft + el.offsetWidth / 2 - vw / 2))
    const top = parseFloat(getComputedStyle(pin).top) || 0
    const travel = root.offsetHeight - pin.offsetHeight
    scrollTo({ top: scrollY + root.getBoundingClientRect().top - top + (x / maxX) * travel, behavior: 'smooth' })
  }

  const onResize = () => layout()
  addEventListener('resize', onResize)
  // pictures without a stored size change shape once they load
  const onLoad = () => layout()
  track.querySelectorAll('img').forEach((img) => { if (!img.complete) img.addEventListener('load', onLoad, { once: true }) })
  mq.addEventListener('change', layout)
  addEventListener('scroll', onScroll, { passive: true })
  track.addEventListener('focusin', onFocus)
  layout()

  return () => {
    removeEventListener('resize', onResize)
    mq.removeEventListener('change', layout)
    removeEventListener('scroll', onScroll)
    track.removeEventListener('focusin', onFocus)
    reset()
  }
}
