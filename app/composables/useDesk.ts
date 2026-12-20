/*
 * Picture windows you can move, resize and minimize, inside a "stage" element. Used by the project
 * preview's Windows view (ProjectPreview.vue) and the Experiences TV on the home page (ExperienceTV.vue).
 *
 * A window's place and width are kept in % of the stage, so the layout survives the page resizing; its
 * height comes from the caller (heightOf), since it follows the picture's shape. Windows the caller lays
 * out itself (with CSS) have no entry until first grabbed: then their current box is measured and kept.
 *
 * Markup: the window has data-win, its title bar calls grab(e, key, 'move') on pointerdown, the corner
 * grip grab(e, key, 'size') and sizeKey(e, key) on keydown; both forward pointermove/up to move/drop.
 */
export interface DeskWin { x: number; y: number; w: number; min: boolean }

export function useDesk(
  stage: Ref<HTMLElement | null | undefined>,
  opts: { heightOf: (key: string, wPx: number) => number; minW?: number; onRaise?: (key: string) => void },
) {
  const wins = ref<Record<string, DeskWin>>({})
  const tray = ref<string[]>([]) // minimized, oldest first
  const MIN_W = opts.minW ?? 18

  const size = () => {
    const r = stage.value?.getBoundingClientRect()
    return { W: r?.width || 1, H: r?.height || 1 }
  }

  /** keep a window inside the stage, and no narrower than MIN_W */
  function clamp(key: string) {
    const win = wins.value[key]
    if (!win) return
    const { W, H } = size()
    win.w = Math.max(MIN_W, Math.min(win.w, 100 - win.x, 100))
    // not taller than the room below it: shrink until it fits
    for (let k = 0; k < 40 && win.w > MIN_W && (win.y / 100) * H + opts.heightOf(key, (win.w / 100) * W) > H; k++) win.w -= 1
    win.x = Math.max(0, Math.min(win.x, 100 - win.w))
    win.y = Math.max(0, Math.min(win.y, 100 - (opts.heightOf(key, (win.w / 100) * W) / H) * 100))
  }

  /** take over a window the caller placed with CSS: measure where it is now */
  function adopt(key: string, el: HTMLElement | null) {
    if (wins.value[key] || !el || !stage.value) return
    const s = stage.value.getBoundingClientRect()
    const r = el.getBoundingClientRect()
    wins.value[key] = { x: ((r.left - s.left) / s.width) * 100, y: ((r.top - s.top) / s.height) * 100, w: (r.width / s.width) * 100, min: false }
    clamp(key)
  }

  let drag: { key: string; kind: 'move' | 'size'; x0: number; y0: number; start: DeskWin } | null = null
  function grab(e: PointerEvent, key: string, kind: 'move' | 'size') {
    if (e.button !== 0 || (kind === 'move' && (e.target as HTMLElement).closest('button'))) return
    e.preventDefault()
    e.stopPropagation()
    adopt(key, (e.currentTarget as HTMLElement).closest<HTMLElement>('[data-win]'))
    opts.onRaise?.(key)
    drag = { key, kind, x0: e.clientX, y0: e.clientY, start: { ...wins.value[key]! } }
    ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
  }
  function move(e: PointerEvent) {
    if (!drag) return
    const { W, H } = size()
    const win = wins.value[drag.key]!
    const dx = ((e.clientX - drag.x0) / W) * 100
    const dy = ((e.clientY - drag.y0) / H) * 100
    if (drag.kind === 'move') { win.x = drag.start.x + dx; win.y = drag.start.y + dy } else win.w = drag.start.w + dx
    clamp(drag.key)
  }
  const drop = () => { drag = null }
  /** the grip with the keyboard: arrow keys grow and shrink the window */
  function sizeKey(e: KeyboardEvent, key: string) {
    const d = e.key === 'ArrowRight' || e.key === 'ArrowUp' ? 4 : e.key === 'ArrowLeft' || e.key === 'ArrowDown' ? -4 : 0
    if (!d) return
    e.preventDefault()
    e.stopPropagation()
    adopt(key, (e.currentTarget as HTMLElement).closest<HTMLElement>('[data-win]'))
    wins.value[key]!.w += d
    clamp(key)
  }

  function minimize(key: string, el?: HTMLElement | null) {
    if (!wins.value[key]) adopt(key, el ?? null)
    if (!wins.value[key]) return
    wins.value[key]!.min = true
    tray.value = [...tray.value.filter((k) => k !== key), key]
  }
  function restore(key: string) {
    const win = wins.value[key]
    if (win) win.min = false
    tray.value = tray.value.filter((k) => k !== key)
    opts.onRaise?.(key)
  }
  const isMin = (key: string) => !!wins.value[key]?.min
  /** inline place and width, once the window has one */
  const place = (key: string) => {
    const win = wins.value[key]
    return win ? { left: `${win.x}%`, top: `${win.y}%`, width: `${win.w}%` } : {}
  }
  function reset() { wins.value = {}; tray.value = [] }

  const onResize = () => Object.keys(wins.value).forEach(clamp)
  onMounted(() => addEventListener('resize', onResize))
  onBeforeUnmount(() => removeEventListener('resize', onResize))

  return { wins, tray, size, clamp, grab, move, drop, sizeKey, minimize, restore, isMin, place, reset }
}
