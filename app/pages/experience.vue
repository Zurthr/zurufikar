<script setup lang="ts">
const { data } = await useSite()
const groups = computed(() => {
  const m = new Map<string, string[]>()
  for (const s of data.value!.skills) m.set(s.group, [...(m.get(s.group) ?? []), s.name])
  return [...m]
})
usePageMeta({ title: 'Experience', description: `Work history of ${data.value!.profile.name}, newest first.` })
</script>

<template>
  <div class="wrap page">
    <header class="page-head">
      <p class="label accent">Changelog</p>
      <h1>Experience</h1>
      <p class="lead">{{ data!.profile.bio }}</p>
    </header>

    <ol class="timeline">
      <TimelineEntry v-for="(e, i) in data!.experiences" :key="e.id" :item="e" :current="i === 0 && !e.end" />
    </ol>

    <section class="section" aria-labelledby="skills-title">
      <SectionHead id="skills-title" index="A" title="Skills" />
      <dl class="skills">
        <div v-for="[g, names] in groups" :key="g">
          <dt class="label">{{ g }}</dt>
          <dd><UiTag v-for="n in names" :key="n">{{ n }}</UiTag></dd>
        </div>
      </dl>
    </section>

    <section v-if="data!.certifications.length" class="section" aria-labelledby="cert-title">
      <SectionHead id="cert-title" index="B" title="Certifications and awards" />
      <ul class="certs">
        <li v-for="c in data!.certifications" :key="c.id">
          <span class="label">{{ fmtMonth(c.date) }}</span>
          <span>{{ c.title }}</span>
          <span class="muted">{{ c.issuer }}</span>
        </li>
      </ul>
    </section>
  </div>
</template>

<style scoped>
.page { padding-bottom: var(--s-6); }
.page-head { max-width: var(--w-prose); padding-block: var(--s-7) var(--s-6); }
.page-head h1 { font-size: var(--t-3xl); line-height: var(--lh-tight); letter-spacing: -0.035em; }
.lead { margin-top: var(--s-3); color: var(--c-muted); font-size: var(--t-lg); line-height: var(--lh-snug); }
.timeline { padding: 0 0 var(--s-6); list-style: none; }
.skills { display: grid; gap: var(--s-4); margin: 0; }
.skills > div { display: grid; gap: var(--s-2); }
@media (min-width: 40rem) { .skills > div { grid-template-columns: 8rem 1fr; } }
.skills dd { display: flex; flex-wrap: wrap; gap: var(--s-2); margin: 0; }
.certs { padding: 0; list-style: none; border-top: var(--b-line); }
.certs li { display: grid; grid-template-columns: 6rem 1fr auto; gap: var(--s-3); padding-block: var(--s-3); border-bottom: var(--b-line); }
.muted { color: var(--c-muted); }
</style>
