/*
 * Image preloading. Pages hand over the images they'll show later (photos the
 * TV cycles to, gallery shots, cartridge art); the client plugin fetches and
 * decodes them in the background, a few at a time, so they're ready before
 * they scroll into view. The loading screen reads the progress.
 */
export interface PreloadState { queued: string[]; done: number; total: number }

export const usePreloadState = () => useState<PreloadState>('preload', () => ({ queued: [], done: 0, total: 0 }))

/** Queue images to fetch in the background. Video files and empty values are skipped. */
export function preloadImages(urls: (string | null | undefined)[]) {
  const st = usePreloadState()
  const seen = new Set(st.value.queued)
  for (const u of urls) {
    if (!u || seen.has(u) || /\.(mp4|webm|mov)(\?|$)/i.test(u)) continue
    seen.add(u)
    st.value.queued.push(u)
    st.value.total++
  }
}
