<script setup lang="ts">
import type { ZoneSection } from '~/composables/useZone'
import type { ExperienceGroup } from '~/utils/experienceGroups'
const { data } = await useSite()
const profile = computed(() => data.value!.profile)
// up to five highlights (projects and experiences); the hero's block world has room for three projects
const highlights = computed(() => buildHighlights(data.value!.projects, data.value!.experiences))
const more = computed(() => data.value!.projects.filter((p) => !highlights.value.some((h) => h.key === `p${p.id}`)))
const groups = computed(() => groupExperiences(data.value!.experiences))
const recent = computed(() => groups.value.slice(0, 5))
// the 6th peeks out from under blocks and leads to the full changelog
const teaser = computed(() => groups.value[5])

/*
 * The TV over the Experiences list previews each role's photos.
 * TEST: in development, roles without photos get 2-4 random ones from
 * picsum.photos so the TV can be seen; remove once real photos exist.
 */
const testPhotos = (key: string, n: number) => Array.from({ length: n }, (_, k) => `https://picsum.photos/seed/zur-${key}-${k}/800/600`)

/** A project's cartridge art: its cover, or a test photo on the dev server */
const cartArt = (p: { slug: string; cover: string | null }) => p.cover || (import.meta.dev ? `https://picsum.photos/seed/zur-cart-${p.slug}/640/400` : null)
const withTest = (key: string, photos: string[] | undefined) =>
  photos?.length ? photos : import.meta.dev ? testPhotos(key, 2 + (key.length % 3)) : []
const tvChannels = computed(() => recent.value.map((g) => ({
  key: g.key,
  title: g.organisation,
  role: g.roles[0]!.role,
  photos: withTest(g.key, g.roles.flatMap((r) => r.images ?? [])),
})))

/* fetch the pictures that aren't on screen yet in the background: TV photos, highlight galleries, cartridge art */
onMounted(() => preloadImages([
  ...tvChannels.value.flatMap((c) => c.photos),
  ...highlights.value.flatMap((h) => [h.cover, ...h.images]),
  ...more.value.map((p) => cartArt(p)),
]))
/* a ticket leads to its role: its own page when it has one, else its place on the timeline */
const ticketLink = (g: ExperienceGroup) => {
  const r = g.roles[0]!
  return r.has_page ? `/experience/${r.slug}` : `/experience#exp-${r.id}`
}
function openTicket(e: MouseEvent | KeyboardEvent, g: ExperienceGroup) {
  if ((e.target as HTMLElement).closest('a')) return // a link inside (Built: …) goes where it goes
  navigateTo(ticketLink(g))
}
const expList = ref<HTMLElement | null>(null)
const expMore = ref<HTMLElement | null>(null)

/* the block veil over it: thin at the top, solid at the bottom, with a fixed scatter */
const VEIL_COLS = 32
const VEIL_ROWS = 6
const veil = Array.from({ length: VEIL_COLS * VEIL_ROWS }, (_, i) => {
  const r = Math.floor(i / VEIL_COLS)
  const c = i % VEIL_COLS
  const h = ((c * 73 + r * 151) % 97) / 97 // 0..1, same on server and client
  return h < (r + 1.5) / VEIL_ROWS
})
const toolkit = computed(() => data.value!.skills.filter((s) => s.group !== 'Focus').slice(0, 12)) // lowest Order first


/* What I do: the first two lead */
const roles = [
  { name: 'AI Ops Engineer', lead: true },
  { name: 'Forward Deployed Engineer', lead: true },
  { name: 'UI/UX' },
  { name: 'Full-Stack' },
  { name: 'Machine Learning Engineer' },
  { name: 'AI Engineer' },
  { name: 'Data Engineer' },
  { name: 'Business Analyst' },
]

/* the big names only; files live in public/Assets/Icons/Marquee/.
   'wide' are wordmarks, 'mark' are compact emblems: each slot only swaps
   within its own kind, so the row keeps its shape. scale enlarges a logo
   whose drawing leaves a lot of room around its name */
const logos = ([
  ['Huawei', 'Huawei', 'wide'],
  ['Telkomsel', 'Telkomsel', 'wide'],
  ['BI', 'Bank Indonesia', 'wide', 1.25],
  ['Bangkit', 'Bangkit Academy', 'wide', 1.2],
  ['NTU', 'NTU Singapore', 'wide', 1.35],
  ['NUSC.png', 'NUS College', 'wide', 1.35],
  ['Blu.png', 'blu by BCA Digital', 'wide'],
  ['TEDx', 'TEDx', 'wide'],
  ['SKKMigas', 'SKK Migas', 'mark'],
  ['TUSAS', 'Turkish Aerospace', 'mark'],
  ['IISMA', 'IISMA', 'mark'],
  ['AIESECSG', 'AIESEC in NTU', 'mark'],
] as [string, string, 'wide' | 'mark', number?][]).map(([n, alt, shape, scale]) => ({ src: `/Assets/Icons/Marquee/${n.includes('.') ? n : `${n}.svg`}`, alt, shape, scale }))

const sections: ZoneSection[] = [
  { id: 'work', nav: 'Highlights', short: 'High.', icon: '/Assets/Icons/Meteor.svg', desc: 'Peer into my beloved craft' },
  { id: 'experience', nav: 'Experiences', short: 'Exp.', icon: '/Assets/Icons/ExpBottle.svg', desc: 'What defined me, built me' },
  { id: 'more', nav: 'Projects', short: 'Prjt.', icon: '/Assets/Icons/Files.svg', desc: 'Experiments and side builds' },
  { id: 'writing', nav: 'Writing', short: 'Write.', icon: '/Assets/Icons/Quill.svg', desc: 'Notes from the workbench' },
  { id: 'contact', nav: 'Contact', short: 'Cont.', icon: '/Assets/Icons/Dino.svg', desc: 'Coffee chats await' },
]
const barCmp = ref<{ $el: HTMLElement } | null>(null)
const bar = computed(() => barCmp.value?.$el ?? null)
const { active, bgOpacity } = useZone(sections, bar)

/*
 * Phones: the hero's two buttons float at the bottom of the screen until the
 * roles marquee scrolls up to meet them, then they slide away (and come back
 * when scrolling up past it again).
 */
const ctaEl = ref<HTMLElement | null>(null)
const marqueeCmp = ref<{ $el: HTMLElement } | null>(null)
const ctaGone = ref(false)
function checkCta() {
  const m = marqueeCmp.value?.$el, c = ctaEl.value
  if (!m || !c) return
  ctaGone.value = m.getBoundingClientRect().top <= c.getBoundingClientRect().bottom
}
onMounted(() => {
  window.addEventListener('scroll', checkCta, { passive: true })
  window.addEventListener('resize', checkCta)
  checkCta()
})
onBeforeUnmount(() => {
  window.removeEventListener('scroll', checkCta)
  window.removeEventListener('resize', checkCta)
})

usePageMeta({ description: `${profile.value.role} in ${profile.value.location}. ${profile.value.minecraft_line}` })
</script>

<template>
  <div>
    <!-- Hero: headline, buttons and logos beside the art; roles underneath -->
    <section class="hero hero-a" aria-labelledby="hero-title">
      <div class="wrap hero-a-top">
        <div class="hero-copy">
          <p class="label hero-kicker"><span class="dot" aria-hidden="true" /> {{ profile.role }} <span class="at-loc"><span class="at">@</span> {{ profile.location }}</span></p>
          <HeroTagline id="hero-title" class="hero-title" :text="profile.headline" />
          <div ref="ctaEl" class="hero-cta" :class="{ gone: ctaGone }">
            <UiButton to="#work">See the work</UiButton>
            <UiButton to="#contact" variant="ghost">Get in touch</UiButton>
          </div>
          <div class="hero-logos">
            <p class="label">Where I've been</p>
            <HeroLogos :logos="logos" />
          </div>
        </div>
        <HeroArt :items="highlights" :name="profile.name" />
      </div>
      <RolesMarquee ref="marqueeCmp" class="hero-roles" :roles="roles" />
    </section>

    <!-- Sticky content zone: sidebar + title bar + background that fades in -->
    <div class="zone" :style="{ '--zone-t': bgOpacity }">
      <div class="zone-bg" :style="{ opacity: bgOpacity }" aria-hidden="true" />
      <ZoneFx :opacity="bgOpacity" />
      <div class="zone-grid">
        <aside class="zone-side">
          <div class="side-pin">
            <ZoneNav :sections="sections" :active="active" />
            <SideMachine />
            <RecommendationBox v-if="data!.recommendations.length" :items="data!.recommendations" />
          </div>
        </aside>

        <div class="zone-main">
          <ZoneBar ref="barCmp" :sections="sections" :active="active" />

          <!-- 01 Featured work -->
          <section id="work" class="zone-sec" aria-labelledby="work-title">
            <h2 id="work-title" class="visually-hidden">Highlights</h2>
            <HighlightInventory :items="highlights" />
            <LevelBridge level="LV.02" done="Inventory closed." icon="tape" status="▶ press play">
              Insert the <em>tapes</em> that made me
            </LevelBridge>
          </section>

          <!-- 02 Experience -->
          <section id="experience" class="zone-sec" aria-labelledby="exp-title">
            <h2 id="exp-title" class="visually-hidden">Experience</h2>
            <!-- the TV switches on over the list and previews each role as it passes under it;
                 it lets go after the changelog teaser -->
            <div class="tv-run">
            <ExperienceTV :channels="tvChannels" :list="expList" :more="expMore" />
            <!-- each ticket holds at the TV's slot while its photos step through, then feeds in -->
            <ol ref="expList" class="timeline">
              <li v-for="(g, i) in recent" :key="g.key" class="hold" :style="{ '--photos': Math.min(tvChannels[i]?.photos.length ?? 1, 4) || 1 }">
                <!-- the ticket opens its role -->
                <ol class="tk tk-link" role="link" tabindex="0" :aria-label="`${g.roles[0]!.role} at ${g.organisation}`" @click="openTicket($event, g)" @keydown.enter="openTicket($event, g)">
                  <TimelineEntry :group="g" :current="i === 0 && !g.end" compact />
                </ol>
              </li>
            </ol>
            <!-- phones: a square TV over tickets that slide sideways -->
            <ExperiencePhone :channels="tvChannels">
              <div v-for="(g, i) in recent" :key="g.key" class="xp-card">
                <ol class="tk tk-link" role="link" tabindex="0" :aria-label="`${g.roles[0]!.role} at ${g.organisation}`" @click="openTicket($event, g)" @keydown.enter="openTicket($event, g)">
                  <TimelineEntry :group="g" :current="i === 0 && !g.end" compact />
                </ol>
              </div>
            </ExperiencePhone>
            <!-- the 6th, half hidden behind blocks; hovering spawns the way to the rest -->
            <div ref="expMore" />
            <NuxtLink v-if="teaser" to="/experience" class="changelog" aria-label="Full changelog: every experience">
              <ol class="timeline tk changelog-peek" aria-hidden="true" inert>
                <TimelineEntry :group="teaser" compact />
              </ol>
              <span class="veil" aria-hidden="true">
                <span v-for="(on, i) in veil" :key="i" :class="{ on }" />
              </span>
              <span class="changelog-block">
                <!-- pixel "!" and "?" bubbles, tilted at the corners -->
                <svg class="pop pop-bang" viewBox="0 0 11 11" shape-rendering="crispEdges" aria-hidden="true">
                  <path class="pop-bg" d="M1 0h9v1h1v8h-1v1H6v1H5v-1H1V9H0V1h1z" />
                  <path class="pop-fg" d="M5 2h1v5H5zM5 8h1v1H5z" />
                </svg>
                <svg class="pop pop-ask" viewBox="0 0 11 11" shape-rendering="crispEdges" aria-hidden="true">
                  <path class="pop-bg" d="M1 0h9v1h1v8h-1v1H6v1H5v-1H1V9H0V1h1z" />
                  <path class="pop-fg" d="M4 2h3v1H4zM3 3h1v1H3zM7 3h1v2H7zM6 5h1v1H6zM5 6h1v1H5zM5 8h1v1H5z" />
                </svg>
                View Full Changelog!
                <svg viewBox="0 0 5 7" width="5" height="7" shape-rendering="crispEdges" aria-hidden="true">
                  <path d="M0 0h2v1H0zM1 1h2v1H1zM2 2h2v1H2zM3 3h2v1H3zM2 4h2v1H2zM1 5h2v1H1zM0 6h2v1H0z" />
                </svg>
              </span>
            </NuxtLink>
            <div v-else class="sec-row"><UiButton to="/experience" variant="ghost">Full changelog →</UiButton></div>
            </div>
            <p class="toolkit label">Toolkit: <span v-for="s in toolkit" :key="s.id">{{ s.name }}</span></p>
            <!-- the sidebar (and its sticky box) is hidden on narrow screens; show the box here,
                 after Experiences and before the lead-in to Projects -->
            <div v-if="data!.recommendations.length" class="rec-inline">
              <RecommendationBox :items="data!.recommendations" />
            </div>
            <LevelBridge level="LV.03" done="End of tape." icon="cart" status="blow on it first…">
              Swap in a <em>cartridge</em>
            </LevelBridge>
          </section>

          <!-- 03 Projects -->
          <section v-if="more.length" id="more" class="zone-sec" aria-labelledby="more-title">
            <h2 id="more-title" class="visually-hidden">Projects</h2>
            <!-- each project is a cartridge: grip on top, a label with its art, pins at the bottom -->
            <ul class="carts">
              <li v-for="(p, i) in more" :id="`build-${p.id}`" :key="p.id" v-reveal class="cart-slot">
                <NuxtLink :to="`/work/${p.slug}`" class="cart">
                  <span class="cart-body">
                    <span class="cart-grip" aria-hidden="true"><span class="cart-no">CART-{{ String(i + 1).padStart(2, '0') }}</span><span class="cart-ridges" /></span>
                    <span class="cart-label">
                      <span class="cart-art">
                        <video v-if="cartArt(p)?.endsWith('.mp4')" :src="cartArt(p)!" muted loop playsinline autoplay />
                        <img v-else-if="cartArt(p)" :src="cartArt(p)!" alt="" loading="lazy">
                        <span v-else class="cart-art-none" aria-hidden="true">{{ p.title.charAt(0) }}</span>
                        <span v-if="p.year" class="cart-year">{{ p.year }}</span>
                      </span>
                      <span class="cart-title">{{ p.title }}</span>
                      <span class="cart-sum">{{ p.summary }}</span>
                      <span class="cart-stack label">{{ p.stack.slice(0, 3).join(' / ') }}</span>
                    </span>
                  </span>
                  <span class="cart-pins" aria-hidden="true" />
                </NuxtLink>
              </li>
            </ul>
            <LevelBridge level="LV.04" done="Game saved." icon="notes" status="reading mode: on">
              Patch notes &amp; <em>dev logs</em>
            </LevelBridge>
          </section>

          <!-- 04 Writing -->
          <section id="writing" class="zone-sec" aria-labelledby="writing-title">
            <div class="sec-row">
              <h2 id="writing-title" class="visually-hidden">Writing</h2>
              <UiButton to="/blog" variant="ghost">All posts →</UiButton>
            </div>
            <div v-if="data!.posts.length" class="posts">
              <BlogCard v-for="p in data!.posts" :key="p.id" :post="p" />
            </div>
            <p v-else class="empty">First posts are on the way.</p>
            <LevelBridge level="LV.05" done="Final level." icon="pad" status="co-op open · coffee optional">
              <em>Player 2</em>, press start
            </LevelBridge>
          </section>

          <!-- 05 Contact -->
          <section id="contact" class="zone-sec contact" aria-labelledby="contact-title">
            <div class="contact-inner">
              <CornerMarks />
              <h2 id="contact-title" class="contact-title">Are you ready to <span class="accent display">build</span> your idea?</h2>
              <p class="contact-copy">I'm open to AI, data and product engineering work. Tell me what you're making.</p>
              <div class="hero-cta">
                <UiButton v-if="profile.email" :href="`mailto:${profile.email}`">Email me</UiButton>
                <UiButton v-else :href="profile.links[0]?.url">Message me on {{ profile.links[0]?.label }}</UiButton>
                <UiButton v-for="l in profile.links.slice(profile.email ? 0 : 1)" :key="l.url" :href="l.url" variant="ghost">{{ l.label }}</UiButton>
              </div>
            </div>
            <LevelBridge level="CLEAR" done="Thanks for playing." icon="coin" status="insert coin to replay" end>
              That's the whole <em>game</em>
            </LevelBridge>
          </section>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
/* tickets lead to their role; hovering one shows the scanner's read outline, nothing else */
.tv-run .tk-link { cursor: pointer; }
.tv-run .tk-link:hover > li, .tv-run .tk-link:focus-visible > li { box-shadow: 0 0 0 2px var(--c-accent); }
.tv-run .tk-link:focus-visible { outline: none; }
/* Hero */
.hero-kicker { display: flex; flex-wrap: wrap; align-items: center; gap: 0 var(--s-2); margin-bottom: var(--s-4); }
/* "@ location" never splits, so the @ always wraps with the place */
.at-loc { white-space: nowrap; }
.at { color: var(--c-accent); }
.dot { width: var(--s-2); height: var(--s-2); background: var(--c-accent); animation: blink 2.4s steps(1) infinite; }
@keyframes blink { 50% { opacity: 0.25; } }
.hero-cta { display: flex; flex-wrap: wrap; gap: var(--s-3); margin-top: var(--s-5); }
/* phones: two equal buttons side by side, filling the width */
@media (max-width: 40rem) {
  /* the two buttons float at the bottom of the screen, 4px up and 2px in from the
     edges, until the roles marquee reaches them (see checkCta) */
  .hero-copy > .hero-cta {
    position: fixed; z-index: 40; left: 2px; right: 2px; bottom: 4px;
    display: grid; grid-template-columns: 1fr auto; gap: 4px; margin: 0;
    transition: transform 0.28s steps(5), opacity 0.28s steps(5);
  }
  .hero-copy > .hero-cta.gone { transform: translateY(calc(100% + 8px)); opacity: 0; pointer-events: none; }
  .hero-copy > .hero-cta > * { justify-content: center; min-height: 0; padding: var(--s-2) var(--s-3); box-shadow: 3px 3px 0 #000; }
  .hero-copy > .hero-cta > :last-child { background: var(--c-bg-deep); font-size: var(--t-xs); }
  /* the copy centres on phones */
  .hero-copy { text-align: center; }
  .hero-copy > .hero-kicker { display: block; text-align: center; }
  .hero-copy > .hero-kicker .dot { display: none; }
  .hero-a-top { gap: var(--s-2); } /* less room between the logos and the photo */
  .hero-logos > .label { text-align: center; }
}
.hero-roles { border-block: var(--b-line); background: var(--c-bg-deep); padding-block: var(--s-3); }

/* A */
.hero-a { display: grid; align-content: space-between; gap: var(--s-6); padding-top: calc(var(--s-7) - 16px); overflow: hidden; }
.hero-a-top { display: grid; gap: var(--s-6); align-items: center; }
.hero-logos { display: grid; gap: var(--s-2); margin-top: var(--s-6); }
@media (min-width: 60rem) {
  /* the hero copy and art sit centred in the space above the marquee, so short screens don't pin them to the top */
  .hero-a { min-height: calc(100vh - var(--nav-h)); grid-template-rows: minmax(0, 1fr) auto; align-content: stretch; padding-top: var(--s-6); }
  .hero-a-top { grid-template-columns: 1.25fr 1fr; align-self: center; }
}

/* Sticky content zone */
.zone { position: relative; border-top: var(--b-line); }
.zone-bg {
  position: absolute;
  inset: 0;
  z-index: -1;
  pointer-events: none;
  background: var(--c-zone);
  transition: opacity var(--d-fast) linear;
}
.zone-grid {
  display: grid;
  width: 100%;
  max-width: var(--w-zone);
  margin-inline: auto;
  padding-inline: var(--gutter);
}
.zone-side { display: none; }
.rec-inline { margin-block: var(--s-6) var(--s-2); }
@media (min-width: 60rem) {
  .zone-grid { grid-template-columns: var(--zone-side) minmax(0, 1fr); gap: var(--s-5); }
  .zone-side { display: block; }
  .rec-inline { display: none; }
}
.zone-main { min-width: 0; padding-bottom: var(--s-6); }
/* sidebar: page index at the top, recommendations pinned to the bottom */
.side-pin {
  position: sticky;
  top: calc(var(--nav-h) + var(--s-4));
  display: flex;
  flex-direction: column;
  gap: var(--s-4);
  height: calc(100vh - var(--nav-h) - var(--s-4) * 2);
  padding-bottom: var(--s-2);
}
/* the recommendations sit at the bottom; the gears follow straight after the index */
.side-pin > :last-child { margin-top: auto; }
.zone-sec { padding-bottom: var(--s-6); }
.sec-row { display: flex; justify-content: flex-end; margin-bottom: var(--s-4); }


/* Projects: cartridges */
.carts { display: grid; grid-template-columns: repeat(auto-fill, minmax(15rem, 1fr)); gap: var(--s-6) var(--s-5); padding: 0; list-style: none; }
.cart-slot { display: flex; }
.cart {
  --cart-bg: color-mix(in srgb, var(--c-zone) calc(var(--zone-t, 0) * 100%), var(--c-bg));
  display: flex;
  flex: 1;
  flex-direction: column;
  color: inherit;
  text-decoration: none;
  transition: transform 0.2s steps(3);
}
.cart-body {
  position: relative;
  display: flex;
  flex: 1;
  flex-direction: column;
  padding: 0 var(--s-3) var(--s-3);
  background: var(--c-card);
  border: 2px solid var(--c-line);
  box-shadow: 5px 5px 0 var(--c-bg-deep);
}
/* the corner cut, stepped like a pixel */
.cart-body::before {
  content: '';
  position: absolute;
  top: -2px;
  right: -2px;
  width: 20px;
  height: 20px;
  background: var(--cart-bg);
  border-left: 2px solid var(--c-line);
  border-bottom: 2px solid var(--c-line);
}
.cart-grip { display: flex; align-items: center; gap: var(--s-3); height: 30px; padding-right: 22px; }
.cart-no { font-family: var(--f-display); font-size: var(--t-md); line-height: 1; color: var(--c-accent); }
.cart-ridges { flex: 1; height: 14px; background: repeating-linear-gradient(transparent 0 2px, var(--c-line) 2px 4px); }
.cart-label {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: var(--s-2);
  padding: var(--s-2) var(--s-2) var(--s-3);
  background: var(--c-bg-deep);
  border: 1px solid var(--c-line);
}
.cart-art { position: relative; display: block; aspect-ratio: 16 / 10; overflow: hidden; background: var(--c-bg); border: 1px solid var(--c-line); }
.cart-art img, .cart-art video { display: block; width: 100%; height: 100%; object-fit: cover; filter: saturate(0.85); transition: filter var(--d-base) var(--ease); }
.cart-art-none {
  display: grid;
  place-items: center;
  height: 100%;
  font-family: var(--f-display);
  font-size: var(--t-3xl, 3rem);
  color: var(--c-accent);
  background:
    linear-gradient(color-mix(in srgb, var(--c-line) 50%, transparent) 1px, transparent 1px) 0 0 / 10px 10px,
    linear-gradient(90deg, color-mix(in srgb, var(--c-line) 50%, transparent) 1px, transparent 1px) 0 0 / 10px 10px;
}
.cart-year { position: absolute; left: 6px; bottom: 6px; padding: 1px 6px; font-family: var(--f-mono); font-size: var(--t-xs); color: var(--c-on-accent); background: var(--c-accent); }
.cart-title { font-weight: 600; font-size: var(--t-md); line-height: var(--lh-snug); color: var(--c-text); }
.cart-sum {
  display: -webkit-box;
  overflow: hidden;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  font-size: var(--t-sm);
  color: var(--c-muted);
}
.cart-stack { margin-top: auto; color: var(--c-muted); }
/* the connector: a narrower tab under the body with a row of contacts */
.cart-pins {
  height: 16px;
  margin: -2px var(--s-5) 0;
  background:
    repeating-linear-gradient(90deg, transparent 0 4px, color-mix(in srgb, var(--c-accent) 45%, var(--c-card)) 4px 10px) 4px 3px / calc(100% - 8px) 9px no-repeat,
    var(--c-card);
  border: 2px solid var(--c-line);
  border-top: 0;
  box-shadow: 5px 5px 0 var(--c-bg-deep);
  transition: background-color var(--d-fast) ease;
}
.cart:hover, .cart:focus-visible { transform: translateY(-6px); }
.cart:hover .cart-body, .cart:focus-visible .cart-body { border-color: var(--c-accent); }
.cart:hover .cart-body::before, .cart:focus-visible .cart-body::before { border-color: var(--c-accent); }
.cart:hover .cart-art img, .cart:hover .cart-art video { filter: none; }
.cart:hover .cart-pins, .cart:focus-visible .cart-pins {
  border-color: var(--c-accent);
  background:
    repeating-linear-gradient(90deg, transparent 0 4px, var(--c-accent) 4px 10px) 4px 3px / calc(100% - 8px) 9px no-repeat,
    var(--c-card);
}
@media (prefers-reduced-motion: reduce) { .cart { transition: none; } }

/* Experience */
.timeline { padding: 0; list-style: none; }
/*
 * Under the TV each experience is a digital ticket, at most 80% wide (less on
 * big screens), fed into the TV's slot; it snaps with its top just under the lip.
 * Stub on the left (ticket number, dates, barcode), a perforation with notches,
 * the role on the right, all over a faint pixel grid.
 */
.tv-run { --ticket-w: min(88%, 50.5rem); } /* ticket width, shared with the TV's slot and the corrupted ticket */
.tv-run .tk { padding: 0; list-style: none; }
/* the hold: a ticket sticks at the slot for one step of scrolling per extra photo */
.tv-run .hold { --step: 150px; list-style: none; }
/* the hold's extra scroll is a spacer, not padding: sticky can't travel into padding */
.tv-run .hold::after { content: ''; display: block; height: calc((var(--photos) - 1) * var(--step)); }
.tv-run .hold > .tk { position: sticky; top: var(--tv-stop, 0px); z-index: 1; }
.tv-run .timeline { display: grid; gap: var(--s-4); padding: 0 0 var(--s-4); counter-reset: tkt; }
.tv-run .tk > li {
  --stub: 8.5rem;
  z-index: 1; /* over the slot's opening */
  margin-inline: auto;
  width: var(--ticket-w);
  grid-template-columns: var(--stub) var(--s-3) 1fr;
  padding: calc(var(--s-4) - 4px) var(--s-4) calc(var(--s-4) - 4px) 0;
  background:
    linear-gradient(color-mix(in srgb, var(--c-line) 35%, transparent) 1px, transparent 1px) 0 0 / 12px 12px,
    linear-gradient(90deg, color-mix(in srgb, var(--c-line) 35%, transparent) 1px, transparent 1px) 0 0 / 12px 12px,
    var(--c-card);
  border: 1px solid var(--c-line);
  box-shadow: 4px 4px 0 var(--c-bg-deep);
  counter-increment: tkt;
  scroll-margin-top: var(--tv-stop, 0px);
}
/* perforation between stub and body */
.tv-run .tk > li::before {
  display: block;
  top: 10px;
  bottom: 10px;
  left: calc(var(--stub) + var(--s-3) / 2);
  border-left: 2px dashed var(--c-line);
}
/* square notches punched out of the top and bottom edge at the perforation */
.tv-run .tk > li::after {
  content: '';
  position: absolute;
  top: -1px;
  bottom: -1px;
  left: calc(var(--stub) + var(--s-3) / 2 - 5px);
  width: 12px;
  background: linear-gradient(var(--c-bg) 0 8px, transparent 8px calc(100% - 8px), var(--c-bg) calc(100% - 8px));
  pointer-events: none;
}
.tv-run .tk > li :deep(.entry-dot) { display: none; }
.tv-run .tk > li :deep(.entry-when) {
  grid-column: 1;
  align-self: stretch;
  flex-direction: column;
  gap: 2px;
  padding-left: var(--s-4);
  text-align: left;
}
.tv-run .tk > li :deep(.entry-when)::before {
  content: 'TKT-' counter(tkt, decimal-leading-zero);
  margin-bottom: var(--s-2);
  font-family: var(--f-display);
  font-size: var(--t-lg);
  line-height: 1;
  letter-spacing: 0.04em;
  color: var(--c-accent);
}
/* barcode at the foot of the stub */
.tv-run .tk > li :deep(.entry-when)::after {
  content: '';
  margin-top: auto;
  height: 22px;
  width: 100%;
  max-width: 6.5rem;
  background: repeating-linear-gradient(90deg, var(--c-muted) 0 2px, transparent 2px 3px, var(--c-muted) 3px 4px, transparent 4px 7px, var(--c-muted) 7px 10px, transparent 10px 12px);
  opacity: 0.55;
}
.tv-run .tk > li :deep(.entry-body) { grid-column: 3; }
/* small screens: the ticket stacks in rows; stub on top, tear line across, role below */
@media (min-width: 52.01rem) {
  /*
   * The scan: two diagonal fronts of yellow pixel squares come down from the
   * top corners (polygons from ExperienceTV); behind them the read part takes
   * the site's orange dot grid. Once read, the ticket blinks its border orange.
   */
  .tv-run .hold[data-scan] > .tk::after,
  .tv-run .hold[data-scan] > .tk::before {
    content: '';
    position: absolute;
    inset: 0 calc((100% - var(--ticket-w)) / 2);
    z-index: 3;
    pointer-events: none;
  }
  .tv-run .hold[data-scan] > .tk::after {
    clip-path: var(--scan-front);
    background: linear-gradient(#ffd23f 0 0);
    -webkit-mask: linear-gradient(90deg, #000 4px, transparent 0) 0 0 / 6px 6px, linear-gradient(#000 4px, transparent 0) 0 0 / 6px 6px;
    -webkit-mask-composite: source-in;
    mask: linear-gradient(90deg, #000 4px, transparent 0) 0 0 / 6px 6px, linear-gradient(#000 4px, transparent 0) 0 0 / 6px 6px;
    mask-composite: intersect;
  }
  .tv-run .hold[data-scan] > .tk::before {
    clip-path: var(--scan-read);
    background: radial-gradient(circle at 1px 1px, rgb(255 122 48 / 0.55) 1px, transparent 1.5px) 0 0 / 6px 6px;
  }
  .tv-run .hold[data-read] > .tk > li { animation: read-blink 0.42s steps(1); }
  @keyframes read-blink {
    0%, 66% { box-shadow: 0 0 0 2px var(--c-accent); }
    33% { box-shadow: 0 0 0 2px #ffd23f; }
  }
}


@media (max-width: 52rem) {
  .tv-run > .timeline { display: none; } /* phones: the tickets live in ExperiencePhone */
  /* the read on phones: from the scanner above, a pixel line sweeps down the ticket, orange dots behind it */
  .tv-run .xp-card { position: relative; }
  .tv-run .xp-card[data-scan]::after,
  .tv-run .xp-card[data-scan]::before { content: ''; position: absolute; left: 0; right: 0; z-index: 3; pointer-events: none; }
  .tv-run .xp-card[data-scan]::after {
    top: calc(var(--scan, 0) * (100% - 8px));
    height: 8px;
    background:
      repeating-linear-gradient(90deg, #ffd23f 0 4px, transparent 4px 6px) 0 0 / 100% 4px no-repeat,
      repeating-linear-gradient(90deg, var(--c-accent) 0 4px, transparent 4px 6px) 3px 4px / 100% 4px no-repeat;
  }
  .tv-run .xp-card[data-scan]::before {
    top: 0;
    height: calc(var(--scan, 0) * (100% - 8px));
    background: radial-gradient(circle at 1px 1px, rgb(255 122 48 / 0.55) 1px, transparent 1.5px) 0 0 / 6px 6px;
  }
  .tv-run .xp-card[data-read] > .tk > li { animation: read-blink 0.42s steps(1); }
  @keyframes read-blink {
    0%, 66% { box-shadow: 0 0 0 2px var(--c-accent); }
    33% { box-shadow: 0 0 0 2px #ffd23f; }
  }
  .tv-run { --ticket-w: 100%; }
  .tv-run .hold::after { display: none; }
  .tv-run .hold > .tk { position: static; }
  .tv-run .tk > li { grid-template-columns: 1fr; gap: 0; padding: 0; }
  .tv-run .tk > li::before, .tv-run .tk > li::after { display: none; }
  .tv-run .tk > li :deep(.entry-when) {
    flex-direction: row;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--s-1) var(--s-3);
    padding: var(--s-3) var(--s-4);
    border-bottom: 2px dashed var(--c-line);
  }
  .tv-run .tk > li :deep(.entry-when)::before { margin: 0; }
  /* phone tickets: number, dates and length on one row */
  .tv-run .xp-card .tk > li :deep(.entry-when) { column-gap: var(--s-2); }
  .tv-run .xp-card .tk > li :deep(.entry-when .label) { font-size: 0.625rem; white-space: nowrap; }
  /* bullets taller than the ticket's room: they scroll with the page while the ticket holds */
  .tv-run .xp-card :deep(.role-more.xp-scrolls) {
    display: block;
    -webkit-mask: linear-gradient(#000 calc(100% - 14px), transparent);
    mask: linear-gradient(#000 calc(100% - 14px), transparent);
  }
  .tv-run .xp-card :deep(.role-more.xp-scrolls.xp-end) { -webkit-mask: none; mask: none; }
  .tv-run .tk > li :deep(.entry-when)::after { order: 9; flex-basis: 100%; margin: var(--s-1) 0 0; width: 100%; max-width: none; height: 18px; } /* barcode across the whole stub */
  .tv-run .tk > li :deep(.entry-body) { position: relative; grid-column: 1; padding: var(--s-4); }
  /* notches punched into the side edges at the tear line */
  .tv-run .tk > li :deep(.entry-body)::before {
    content: '';
    position: absolute;
    top: -7px;
    left: -1px;
    right: -1px;
    height: 12px;
    background: linear-gradient(90deg, var(--c-bg) 0 8px, transparent 8px calc(100% - 8px), var(--c-bg) calc(100% - 8px));
    pointer-events: none;
  }
}


/*
 * The 6th experience as a corrupted ticket: split colours, slices that jump
 * sideways, an unreadable number, dead pixels eating it from the bottom.
 * Hover spawns the "View Full Changelog!" block.
 */
.changelog { position: relative; display: block; max-height: 9.5rem; overflow: hidden; color: inherit; text-decoration: none; }
.changelog-peek { opacity: 0.8; pointer-events: none; padding-bottom: 0; }
.changelog-peek > li {
  text-shadow: -2px 0 rgb(255 42 109 / 0.55), 2px 0 rgb(41 231 255 / 0.55);
  filter: saturate(0.4);
  animation: corrupt 2.6s steps(1) infinite;
}
.changelog-peek > li :deep(.entry-when)::before { content: 'TKT-\2588?'; color: #ff2a6d; }
.changelog:hover .changelog-peek > li, .changelog:focus-visible .changelog-peek > li { animation-duration: 0.9s; }
@keyframes corrupt {
  0%, 100% { transform: none; clip-path: none; }
  8% { transform: translateX(-6px); clip-path: inset(12% 0 64% 0); }
  9% { transform: none; clip-path: none; }
  41% { transform: translateX(5px) skewX(-6deg); clip-path: inset(48% 0 30% 0); }
  43% { transform: none; clip-path: none; }
  72% { transform: translateX(-3px); }
  73% { transform: none; }
}
/* static over the ticket */
.changelog::after {
  content: '';
  position: absolute;
  top: 0;
  bottom: 0;
  left: 50%;
  width: var(--ticket-w);
  transform: translateX(-50%);
  pointer-events: none;
  background: repeating-linear-gradient(transparent 0 2px, rgb(0 0 0 / 0.22) 2px 3px);
}
/* dead pixels, over the ticket only */
.veil { position: absolute; top: 0; bottom: 0; left: 50%; width: var(--ticket-w); transform: translateX(-50%); display: grid; grid-template-columns: repeat(32, 1fr); grid-template-rows: repeat(6, 1fr); pointer-events: none; }
.veil span.on { background: color-mix(in srgb, var(--c-zone) calc(var(--zone-t, 0) * 100%), var(--c-bg)); }
.veil span.on:nth-child(29n) { background: color-mix(in srgb, #ff2a6d 35%, var(--c-bg)); }
.veil span.on:nth-child(37n) { background: color-mix(in srgb, #29e7ff 30%, var(--c-bg)); }
.changelog-block {
  position: absolute;
  left: 50%;
  top: 50%;
  display: inline-flex;
  align-items: center;
  gap: var(--s-2);
  padding: var(--s-2) var(--s-4);
  font-family: var(--f-display);
  font-size: var(--t-lg);
  font-weight: 400;
  color: var(--c-bg-deep);
  background: var(--c-accent);
  box-shadow: 4px 4px 0 var(--c-bg-deep);
  transform: translate(-50%, -50%) scale(0);
  transition: transform 0.24s steps(4);
}
.changelog-block > svg:not(.pop) { fill: currentColor; image-rendering: pixelated; }
.pop {
  position: absolute;
  z-index: 1;
  width: 36px;
  height: 36px;
  image-rendering: pixelated;
  filter: drop-shadow(2px 2px 0 var(--c-bg-deep));
  transition: transform 0.2s steps(2);
}
.pop-bang { left: -20px; top: -24px; transform: rotate(-14deg); }
.pop-ask { right: -18px; top: -22px; transform: rotate(12deg); }
.pop-bang .pop-bg { fill: #f5c542; }
.pop-ask .pop-bg { fill: #efe3cf; }
.pop-fg { fill: var(--c-bg-deep); }
/* a little wiggle once the block has popped up */
.changelog:hover .pop-bang { transform: rotate(-20deg) translateY(-2px); transition-delay: 0.24s; }
.changelog:hover .pop-ask { transform: rotate(18deg) translateY(-2px); transition-delay: 0.3s; }
.changelog:hover .changelog-block, .changelog:focus-visible .changelog-block { transform: translate(-50%, -50%) scale(1); }
/* no hover on touch screens: the block is simply there */
@media (hover: none) { .changelog-block { transform: translate(-50%, -50%) scale(1); } }
@media (prefers-reduced-motion: reduce) { .changelog-block { transition: none; } .changelog-peek > li { animation: none; } }
.toolkit { display: flex; flex-wrap: wrap; gap: var(--s-1) var(--s-3); margin-top: var(--s-4); padding-top: var(--s-4); border-top: var(--b-dash); }
.toolkit span { color: var(--c-text); }

/* Writing */
.posts { display: grid; gap: var(--s-4); }
@media (min-width: 52rem) { .posts { grid-template-columns: repeat(3, 1fr); } }
.empty { color: var(--c-muted); }

/* Contact */
.contact-inner {
  position: relative;
  padding-block: var(--s-7);
  border: var(--b-line);
  background: var(--c-card);
  padding-inline: var(--s-5);
}
@media (min-width: 52rem) { .contact-inner { padding: var(--s-8); } }
.contact-title { max-width: 18ch; margin-top: var(--s-3); font-size: var(--t-2xl); line-height: var(--lh-tight); }
.contact-title .display { font-size: 1.35em; line-height: 0.8; }
.contact-copy { max-width: 36rem; margin-top: var(--s-3); color: var(--c-muted); font-size: var(--t-lg); }
.contact .hero-cta { margin-top: var(--s-5); }
.contact-title { margin-top: 0; }
</style>
