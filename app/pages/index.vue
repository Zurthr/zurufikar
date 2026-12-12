<script setup lang="ts">
import type { ZoneSection } from '~/composables/useZone'
const { data } = await useSite()
const profile = computed(() => data.value!.profile)
const featured = computed(() => data.value!.projects.filter((p) => p.featured).slice(0, 3))
const more = computed(() => data.value!.projects.filter((p) => !featured.value.includes(p)))
const recent = computed(() => data.value!.experiences.slice(0, 4))
const toolkit = computed(() => data.value!.skills.filter((s) => s.group !== 'Focus'))

// Headline with one accent word: "I design and build *AI* products."
const headline = computed(() => profile.value.headline.split(/\*(.+?)\*/))

const logos = [
  'BI', 'IISMA', 'IISMASG', 'DASPRO', 'AIESECNTU', 'SES', 'Archipel', 'AIESECBdg', 'Cybersec', 'EDM',
].map((n) => ({ src: `/Assets/Icons/Marquee/${n}.svg`, alt: n }))

const sections: ZoneSection[] = [
  { id: 'work', nav: 'Key creations', icon: '/Assets/Icons/Meteor.svg', title: 'A highlight of my proudest', subtitle: 'CREATIONS', description: 'Peer into my beloved craft', sub: 'A product of ever-burning coffee and Ylang Ylang tea.' },
  { id: 'more', nav: 'More builds', icon: '/Assets/Icons/Files.svg', title: 'A showcase of my other', subtitle: 'PROJECTS', description: 'Explore the wider workshop', sub: 'From experiments to client work, each tells a story.' },
  { id: 'experience', nav: 'Experience', icon: '/Assets/Icons/ExpBottle.svg', title: 'A journey through my', subtitle: 'EXPERIENCES', description: 'Professional milestones', sub: 'Where I learned, grew, and made an impact.' },
  { id: 'writing', nav: 'Writing', icon: '/Assets/Icons/Quill.svg', title: 'Notes from my', subtitle: 'WORKBENCH', description: 'Written down as I build', sub: 'Lessons, write-ups and the odd rant.' },
  { id: 'contact', nav: 'Contact', icon: '/Assets/Icons/Dino.svg', title: 'Ready to start a', subtitle: 'CONVERSATION', description: "Let's build something together", sub: 'Coffee chats and collaboration await.' },
]
const barCmp = ref<{ $el: HTMLElement } | null>(null)
const bar = computed(() => barCmp.value?.$el ?? null)
const { active, current, bgOpacity } = useZone(sections, bar)

usePageMeta({ description: `${profile.value.role} in ${profile.value.location}. ${profile.value.minecraft_line}` })
</script>

<template>
  <div>
    <!-- Hero -->
    <section class="hero wrap" aria-labelledby="hero-title">
      <div class="hero-copy">
        <p class="label hero-kicker"><span class="dot" aria-hidden="true" /> {{ profile.role }} · {{ profile.location }}</p>
        <h1 id="hero-title" class="hero-title">
          <template v-for="(part, i) in headline" :key="i"><span v-if="i % 2" class="accent">{{ part }}</span><template v-else>{{ part }}</template></template>
        </h1>
        <p class="hero-mc"><span class="pixel">Hey, I'm Zur!</span> {{ profile.minecraft_line }}</p>
        <div class="hero-cta">
          <UiButton to="#work">See the work</UiButton>
          <UiButton to="#contact" variant="ghost">Get in touch</UiButton>
        </div>
      </div>
      <div class="hero-art">
        <BlockWorld :projects="featured" />
      </div>
    </section>

    <!-- Where I've been -->
    <section class="been" aria-labelledby="been-title">
      <div class="wrap been-inner">
        <h2 id="been-title" class="label">Where I've been</h2>
        <div class="marquee">
          <ul class="marquee-track">
            <li v-for="(l, i) in [...logos, ...logos]" :key="i" :aria-hidden="i >= logos.length">
              <img :src="l.src" :alt="i < logos.length ? l.alt : ''" loading="lazy" height="32">
            </li>
          </ul>
        </div>
      </div>
    </section>

    <!-- Sticky content zone: sidebar + title bar + background that fades in -->
    <div class="zone">
      <div class="zone-bg" :style="{ opacity: bgOpacity }" aria-hidden="true" />
      <div class="zone-grid">
        <aside class="zone-side">
          <ZoneNav :sections="sections" :active="active" />
        </aside>

        <div class="zone-main">
          <ZoneBar ref="barCmp" :section="current" />

          <!-- 01 Featured work -->
          <section id="work" class="zone-sec" aria-labelledby="work-title">
            <h2 id="work-title" class="visually-hidden">Selected work</h2>
            <WorkShowcase :projects="featured" />
            <div class="bridge">
              <p class="bridge-big">These pride-inducing creations, from over the years</p>
              <p>Though there's plenty more below to see</p>
              <p class="label">introducing…</p>
            </div>
          </section>

          <!-- 02 More builds -->
          <section v-if="more.length" id="more" class="zone-sec" aria-labelledby="more-title">
            <h2 id="more-title" class="visually-hidden">More builds</h2>
            <ul class="builds">
              <li v-for="p in more" :key="p.id" v-reveal class="build">
                <span class="label build-year">{{ p.year }}</span>
                <NuxtLink :to="`/work/${p.slug}`" class="build-title">{{ p.title }}</NuxtLink>
                <span class="build-sum">{{ p.summary }}</span>
                <span class="build-stack label">{{ p.stack.join(' / ') }}</span>
              </li>
            </ul>
            <div class="bridge">
              <p>Embarking on what made me, me…</p>
              <p class="bridge-big">Next stop: experience</p>
              <p class="label">ride starts in 3.. 2.. 1..</p>
            </div>
          </section>

          <!-- 03 Experience -->
          <section id="experience" class="zone-sec" aria-labelledby="exp-title">
            <div class="sec-row">
              <h2 id="exp-title" class="visually-hidden">Experience</h2>
              <UiButton to="/experience" variant="ghost">Full changelog →</UiButton>
            </div>
            <ol class="timeline">
              <TimelineEntry v-for="(e, i) in recent" :key="e.id" :item="e" :current="i === 0 && !e.end" />
            </ol>
            <p class="toolkit label">Toolkit: <span v-for="s in toolkit" :key="s.id">{{ s.name }}</span></p>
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
            <div class="bridge">
              <p>Psst… we're almost at the end</p>
              <p class="bridge-big">Here's my contact</p>
              <p class="label">coffee dates await..</p>
            </div>
          </section>

          <!-- 05 Contact -->
          <section id="contact" class="zone-sec contact" aria-labelledby="contact-title">
            <div class="contact-inner">
              <CornerMarks />
              <h2 id="contact-title" class="contact-title">Are you ready to <span class="accent pixel">build</span> your idea?</h2>
              <p class="contact-copy">I'm open to AI, data and product engineering work. Tell me what you're making.</p>
              <div class="hero-cta">
                <UiButton v-if="profile.email" :href="`mailto:${profile.email}`">Email me</UiButton>
                <UiButton v-else :href="profile.links[0]?.url">Message me on {{ profile.links[0]?.label }}</UiButton>
                <UiButton v-for="l in profile.links.slice(profile.email ? 0 : 1)" :key="l.url" :href="l.url" variant="ghost">{{ l.label }}</UiButton>
              </div>
            </div>
            <div class="bridge">
              <p>Seems like this is the edge…</p>
              <p class="bridge-big">Thank you for visiting!</p>
              <p class="label">don't forget to say hi :)</p>
            </div>
          </section>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
/* Hero */
.hero {
  display: grid;
  gap: var(--s-6);
  align-items: center;
  padding-block: var(--s-7) var(--s-6);
}
@media (min-width: 60rem) {
  .hero { grid-template-columns: 1.05fr 1fr; padding-block: var(--s-8); min-height: calc(88vh - var(--nav-h)); }
}
.hero-kicker { display: flex; align-items: center; gap: var(--s-2); margin-bottom: var(--s-4); }
.dot { width: var(--s-2); height: var(--s-2); background: var(--c-accent); animation: blink 2.4s steps(1) infinite; }
@keyframes blink { 50% { opacity: 0.25; } }
.hero-title { font-size: var(--t-3xl); line-height: var(--lh-tight); letter-spacing: -0.035em; font-weight: 600; }
.hero-mc { max-width: 34rem; margin-top: var(--s-4); font-size: var(--t-lg); color: var(--c-muted); line-height: var(--lh-snug); }
.hero-mc .pixel { display: block; margin-bottom: var(--s-2); color: var(--c-text); font-size: var(--t-md); }
.hero-cta { display: flex; flex-wrap: wrap; gap: var(--s-3); margin-top: var(--s-5); }
.hero-art { max-width: 36rem; width: 100%; margin-inline: auto; }

/* Logos */
.been { border-top: var(--b-line); border-bottom: var(--b-line); background: var(--c-bg-deep); }
.been-inner { display: grid; gap: var(--s-3); padding-block: var(--s-4); }
@media (min-width: 52rem) { .been-inner { grid-template-columns: 10rem 1fr; align-items: center; } }
.been h2 { font-weight: 400; }
.marquee { overflow: hidden; mask-image: linear-gradient(to right, transparent, #000 10%, #000 90%, transparent); }
.marquee-track { display: flex; gap: var(--s-6); width: max-content; padding: 0; list-style: none; animation: marquee 50s linear infinite; }
.marquee:hover .marquee-track { animation-play-state: paused; }
@keyframes marquee { to { transform: translateX(calc(-50% - var(--s-6) / 2)); } }
.marquee-track img { height: var(--s-5); width: auto; filter: grayscale(1) brightness(1.4) contrast(0.9); opacity: 0.7; transition: opacity var(--d-fast); }
.marquee-track img:hover { opacity: 1; filter: none; }

/* Sticky content zone */
.zone { position: relative; border-top: var(--b-line); }
.zone-bg {
  position: absolute;
  inset: 0;
  z-index: -1;
  pointer-events: none;
  background: url('/Assets/Images/Footer2.png') center bottom / cover no-repeat fixed;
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
@media (min-width: 60rem) {
  .zone-grid { grid-template-columns: var(--zone-side) minmax(0, 1fr); gap: var(--s-5); }
  .zone-side { display: block; }
}
.zone-main { min-width: 0; padding-bottom: var(--s-6); }
.zone-sec { padding-bottom: var(--s-6); }
.sec-row { display: flex; justify-content: flex-end; margin-bottom: var(--s-4); }
.bridge {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--s-1);
  padding-block: var(--s-7) var(--s-3);
  text-align: center;
  color: var(--c-muted);
}
.bridge-big { font-size: var(--t-xl); font-weight: 600; color: var(--c-text); letter-spacing: -0.02em; }

/* More builds */
.builds { padding: 0; list-style: none; border-top: var(--b-line); }
.build {
  display: grid;
  grid-template-columns: 4rem 1fr;
  gap: var(--s-1) var(--s-3);
  padding-block: var(--s-3);
  border-bottom: var(--b-line);
}
.build-title { font-weight: 500; text-decoration: none; }
.build-sum, .build-stack { grid-column: 2; color: var(--c-muted); font-size: var(--t-sm); }
@media (min-width: 52rem) {
  .build { grid-template-columns: 4rem 16rem 1fr 12rem; align-items: baseline; }
  .build-sum, .build-stack { grid-column: auto; }
  .build-stack { text-align: right; }
}

/* Experience */
.timeline { padding: 0; list-style: none; }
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
.contact-title .pixel { font-weight: 400; }
.contact-copy { max-width: 36rem; margin-top: var(--s-3); color: var(--c-muted); font-size: var(--t-lg); }
.contact .hero-cta { margin-top: var(--s-5); }
.contact-title { margin-top: 0; }
</style>
