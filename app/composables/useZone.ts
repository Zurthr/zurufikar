/*
 * Sticky content zone: tracks which section holds the middle of the viewport,
 * and how far the zone's title bar is from the top (drives the background fade).
 */
export interface ZoneSection {
  id: string
  nav: string
  icon: string
  title: string
  subtitle: string
  description: string
  sub: string
}

export function useZone(sections: ZoneSection[], bar: Ref<HTMLElement | null> | ComputedRef<HTMLElement | null>) {
  const active = ref(sections[0]!.id)
  const bgOpacity = ref(0)
  let raf = 0

  function measure() {
    raf = 0
    const vh = window.innerHeight
    // Background: fades in as the bar travels from 40% of the viewport to the top
    if (bar.value) {
      const top = bar.value.getBoundingClientRect().top
      const t = Math.min(1, Math.max(0, 1 - top / (vh * 0.4)))
      bgOpacity.value = 1 - (1 - t) ** 2
    }
    const mid = vh / 2
    for (const s of sections) {
      const el = document.getElementById(s.id)
      if (!el) continue
      const r = el.getBoundingClientRect()
      if (r.top <= mid && r.bottom > mid) { active.value = s.id; break }
    }
  }
  const onScroll = () => { if (!raf) raf = requestAnimationFrame(measure) }

  onMounted(() => {
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll)
    measure()
  })
  onBeforeUnmount(() => {
    window.removeEventListener('scroll', onScroll)
    window.removeEventListener('resize', onScroll)
    cancelAnimationFrame(raf)
  })

  const current = computed(() => sections.find((s) => s.id === active.value)!)
  return { active, current, bgOpacity }
}
