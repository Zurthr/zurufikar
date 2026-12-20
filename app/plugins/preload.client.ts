/*
 * Works through the preload queue: four images at a time, each fetched and
 * decoded off the main thread, so a later <img> with the same URL shows at
 * once. On start it also adds every image already in the page, including
 * lazy ones still out of view.
 */
export default defineNuxtPlugin((nuxtApp) => {
  const st = usePreloadState()
  const started = new Set<string>()
  let running = 0
  const LIMIT = 4

  function pump() {
    for (const url of st.value.queued) {
      if (running >= LIMIT) return
      if (started.has(url)) continue
      started.add(url)
      running++
      const img = new Image()
      img.decoding = 'async'
      const finish = () => { running--; st.value.done++; pump() }
      img.onload = () => { img.decode().catch(() => {}).finally(finish) }
      img.onerror = finish
      img.src = url
    }
  }

  nuxtApp.hook('app:mounted', () => {
    preloadImages([...document.images].map((i) => i.currentSrc || i.src))
    pump()
    watch(() => st.value.total, () => pump())
  })
})
