<script setup lang="ts">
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

    <!-- Selected work -->
    <section id="work" class="section wrap" aria-labelledby="work-title">
      <SectionHead id="work-title" index="01" title="Selected work">
        <p class="label">{{ featured.length }} figures</p>
      </SectionHead>
      <div class="figs">
        <FigureCard v-for="(p, i) in featured" :key="p.id" :project="p" :n="i + 1" />
      </div>
    </section>

    <!-- More builds -->
    <section v-if="more.length" class="section wrap" aria-labelledby="more-title">
      <SectionHead id="more-title" index="02" title="More builds" />
      <ul class="builds">
        <li v-for="p in more" :key="p.id" v-reveal class="build">
          <span class="label build-year">{{ p.year }}</span>
          <NuxtLink :to="`/work/${p.slug}`" class="build-title">{{ p.title }}</NuxtLink>
          <span class="build-sum">{{ p.summary }}</span>
          <span class="build-stack label">{{ p.stack.join(' / ') }}</span>
        </li>
      </ul>
    </section>

    <!-- Experience -->
    <section class="section wrap" aria-labelledby="exp-title">
      <SectionHead id="exp-title" index="03" title="Experience">
        <UiButton to="/experience" variant="ghost">Full changelog →</UiButton>
      </SectionHead>
      <ol class="timeline">
        <TimelineEntry v-for="(e, i) in recent" :key="e.id" :item="e" :current="i === 0 && !e.end" />
      </ol>
      <p class="toolkit label">Toolkit: <span v-for="s in toolkit" :key="s.id">{{ s.name }}</span></p>
    </section>

    <!-- Writing -->
    <section class="section wrap" aria-labelledby="writing-title">
      <SectionHead id="writing-title" index="04" title="Writing">
        <UiButton to="/blog" variant="ghost">All posts →</UiButton>
      </SectionHead>
      <div v-if="data!.posts.length" class="posts">
        <BlogCard v-for="p in data!.posts" :key="p.id" :post="p" />
      </div>
      <p v-else class="empty">First posts are on the way.</p>
    </section>

    <!-- Contact -->
    <section id="contact" class="section wrap contact" aria-labelledby="contact-title">
      <div class="contact-inner">
        <CornerMarks />
        <p class="label">§ 05 · Contact</p>
        <h2 id="contact-title" class="contact-title">Are you ready to <span class="accent pixel">build</span> your idea?</h2>
        <p class="contact-copy">I'm open to AI, data and product engineering work. Tell me what you're making.</p>
        <div class="hero-cta">
          <UiButton v-if="profile.email" :href="`mailto:${profile.email}`">Email me</UiButton>
          <UiButton v-else :href="profile.links[0]?.url">Message me on {{ profile.links[0]?.label }}</UiButton>
          <UiButton v-for="l in profile.links.slice(profile.email ? 0 : 1)" :key="l.url" :href="l.url" variant="ghost">{{ l.label }}</UiButton>
        </div>
      </div>
    </section>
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

/* Work */
.figs { display: grid; gap: var(--s-6); }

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
</style>
