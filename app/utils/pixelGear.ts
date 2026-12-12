/** Rasterise a gear onto a pixel grid (hub, spokes, rim, teeth) as one SVG path. */
export function pixelGear(teeth: number, rOut: number) {
  const rBody = rOut - Math.max(2, Math.round(rOut * 0.12))
  const rRim = rBody - Math.max(2, Math.round(rOut * 0.12))
  const rHub = Math.max(3, Math.round(rOut * 0.32))
  const rHole = Math.max(1, Math.round(rHub * 0.45))
  const spokes = teeth > 10 ? 6 : 4
  const size = rOut * 2
  let path = ''
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const dx = x + 0.5 - rOut
      const dy = y + 0.5 - rOut
      const r = Math.hypot(dx, dy)
      const a = (Math.atan2(dy, dx) + Math.PI * 2) % (Math.PI * 2)
      const tooth = ((a / (Math.PI * 2)) * teeth) % 1 < 0.5
      const spoke = Math.abs(Math.sin((a * spokes) / 2)) < 1.4 / Math.max(r, 1)
      const on =
        (r >= rHole && r <= rHub) ||
        (r > rHub && r < rRim && spoke) ||
        (r >= rRim && r <= rBody) ||
        (r > rBody && r <= rOut && tooth)
      if (on) path += `M${x} ${y}h1v1h-1z`
    }
  }
  return { size, path, teeth, pitch: (rBody + rOut) / 2 }
}

/** Scroll-linked rotation, snapped to half-tooth steps so it ticks like a bitmap. */
export function useGearTurn(teeth: number, degPerPx = 0.12) {
  const deg = ref(0)
  const y = ref(0)
  let reduced = false
  const step = 360 / (teeth * 2)
  function onScroll() {
    y.value = window.scrollY
    if (!reduced) deg.value = Math.round((window.scrollY * degPerPx) / step) * step
  }
  onMounted(() => {
    reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
    window.addEventListener('scroll', onScroll, { passive: true })
    onScroll()
  })
  onBeforeUnmount(() => window.removeEventListener('scroll', onScroll))
  return { deg, y }
}
