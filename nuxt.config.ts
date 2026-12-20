// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
  compatibilityDate: '2026-12-01',
  devtools: { enabled: false },
  // dev server only: let Cloudflare quick tunnels (*.trycloudflare.com) reach it
  vite: { server: { allowedHosts: ['.trycloudflare.com'] } },

  css: ['~/assets/css/tokens.css', '~/assets/css/base.css', '~/assets/css/page.css'],

  runtimeConfig: {
    public: {
      supabaseUrl: '',
      supabaseAnonKey: '',
      siteUrl: 'https://zurufikar.dev',
    },
  },

  app: {
    head: {
      htmlAttrs: { lang: 'en' },
      titleTemplate: (t?: string) => (t ? `${t} · Zur` : 'Zur · AI products, built for real life'),
      meta: [
        { name: 'viewport', content: 'width=device-width, initial-scale=1' },
        { name: 'theme-color', content: '#1E252B' },
        { property: 'og:site_name', content: 'Zur' },
        { name: 'twitter:card', content: 'summary_large_image' },
      ],
      link: [
        { rel: 'icon', href: '/favicon.ico', sizes: 'any' },
        { rel: 'icon', type: 'image/svg+xml', href: '/favicon.svg' },
        { rel: 'apple-touch-icon', href: '/apple-touch-icon.png' },
        { rel: 'manifest', href: '/site.webmanifest' },
        { rel: 'alternate', type: 'application/rss+xml', title: 'Zur · Writing', href: '/rss.xml' },
        { rel: 'preconnect', href: 'https://fonts.googleapis.com' },
        { rel: 'preconnect', href: 'https://fonts.gstatic.com', crossorigin: '' },
        {
          rel: 'stylesheet',
          href: 'https://fonts.googleapis.com/css2?family=Geist:wght@400;500;600;700&family=Geist+Mono:wght@400;500&family=Jersey+10&family=Instrument+Serif&display=swap',
        },
      ],
    },
  },

  routeRules: {
    '/admin': { ssr: false },
    '/admin/**': { ssr: false },
  },

  // Hostinger's Node.js web apps run `npm run build` then `npm start` (node .output/server/index.mjs)
  nitro: { preset: 'node-server' },
})
