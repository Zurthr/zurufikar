// v-reveal: fades an element up when it enters the viewport.
// Server-rendered content stays visible; .js (set on the client) turns the effect on.
export default defineNuxtPlugin((nuxtApp) => {
  let io: IntersectionObserver | null = null
  if (import.meta.client) {
    document.documentElement.classList.add('js')
    io = new IntersectionObserver(
      (entries) => entries.forEach((e) => {
        if (e.isIntersecting) { e.target.classList.add('is-in'); io!.unobserve(e.target) }
      }),
      { rootMargin: '0px 0px -8% 0px' },
    )
  }
  nuxtApp.vueApp.directive('reveal', {
    getSSRProps: () => ({ class: 'reveal' }),
    mounted(el: HTMLElement) {
      el.classList.add('reveal')
      io?.observe(el)
    },
    unmounted(el: HTMLElement) {
      io?.unobserve(el)
    },
  })
})
