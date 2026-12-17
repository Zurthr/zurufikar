/*
 * Scroll-held steps, shared by the Highlights versions. The component wraps its
 * UI in `jack` (a tall runway) whose first child pins (position: sticky, set in
 * the component's CSS on wide screens). Scrolling through the runway steps
 * through `count` items; the page scrolls normally the whole time (no wheel
 * hijacking), so keyboard, trackpad and screen readers keep working.
 *
 * Where the pin isn't sticky (narrow screens), nothing is held and `active`
 * follows `pick()` instead.
 */
export function useScrollSteps(count: Ref<number> | ComputedRef<number>, enabled: () => boolean = () => true) {
  const jack = ref<HTMLElement | null>(null)
  const pinned = ref(false)
  const stepActive = ref(0)
  const local = ref(0) // 0..1 progress within the current step
  const manual = ref(0)
  // where each item's stretch rests: px from the runway top, plus the pin's top for scroll-margin
  const snaps = ref<number[]>([])
  const pinTopPx = ref(0)
  const HOLD = 0.08 // must pass a boundary by this much of a step before switching, so it never flaps

  const pinOf = () => (jack.value?.firstElementChild as HTMLElement | null) ?? null
  function geometry() {
    const el = jack.value
    const pin = pinOf()
    if (!el || !pin || !enabled() || getComputedStyle(pin).position !== 'sticky') return null
    const pinTop = parseFloat(getComputedStyle(pin).top) || 0
    const travel = Math.max(1, el.offsetHeight - pin.offsetHeight)
    return { el, pinTop, travel }
  }

  function measure() {
    const n = unref(count)
    const g = geometry()
    pinned.value = !!g
    if (!g || !n) return
    const p = Math.min(1, Math.max(0, (g.pinTop - g.el.getBoundingClientRect().top) / g.travel))
    const f = p * n
    const prev = stepActive.value
    let k = Math.min(n - 1, Math.floor(f))
    if (k > prev && f - k < HOLD && p < 1) k = Math.max(prev, k - 1)
    else if (k < prev && prev - f < HOLD && p > 0) k = Math.min(prev, k + 1)
    stepActive.value = k
    snaps.value = Array.from({ length: n }, (_, i) => Math.round(((i + 0.5) / n) * g.travel))
    // the page's own scroll-padding-top already offsets snapping, so only the rest goes in scroll-margin
    pinTopPx.value = g.pinTop - (parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0)
    local.value = stepActive.value === n - 1 && p >= 1 ? 1 : f - Math.floor(f)
  }
  // measured straight on each scroll event: a few rect reads, and it keeps working where frames are throttled
  const onScroll = () => measure()

  /** Go to item i: scroll to its stretch of the runway, or just select it when nothing is held */
  function pick(i: number) {
    const n = unref(count)
    if (!n) return
    const k = Math.max(0, Math.min(n - 1, i))
    const g = geometry()
    if (!g) { manual.value = k; return }
    const y = scrollY + g.el.getBoundingClientRect().top - g.pinTop + ((k + 0.5) / n) * g.travel
    scrollTo({ top: y, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })
  }

  const active = computed(() => (pinned.value ? stepActive.value : manual.value))
  // when the hold is switched on or off (e.g. phones), measure again straight away
  watch(enabled, () => measure())

  onMounted(() => {
    addEventListener('scroll', onScroll, { passive: true })
    addEventListener('resize', onScroll)
    measure()
  })
  onBeforeUnmount(() => {
    removeEventListener('scroll', onScroll)
    removeEventListener('resize', onScroll)
  })

  return { jack, active, local, pinned, pick, snaps, pinTopPx }
}
