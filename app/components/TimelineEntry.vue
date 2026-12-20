<script setup lang="ts">
import type { ExperienceGroup } from '~/utils/experienceGroups'
const props = defineProps<{ group: ExperienceGroup; current?: boolean; compact?: boolean }>()
const single = computed(() => props.group.roles.length === 1)
</script>

<template>
  <li :id="single ? `exp-${group.roles[0]!.id}` : undefined" v-reveal class="entry">
    <div class="entry-when">
      <span class="label">{{ fmtMonth(group.start) }} → {{ fmtMonth(group.end) }}</span>
      <span class="label entry-span">{{ spanMonths(group.start, group.end) }}</span>
    </div>
    <span class="entry-dot" :class="{ 'is-current': current }" aria-hidden="true" />

    <!-- one role: the role is the heading -->
    <div v-if="single" class="entry-body">
      <h3>
        <NuxtLink v-if="!compact && group.roles[0]!.has_page" :to="`/experience/${group.roles[0]!.slug}`" class="role-link">{{ group.roles[0]!.role }}</NuxtLink>
        <template v-else>{{ group.roles[0]!.role }}</template>
      </h3>
      <p class="entry-org">
        {{ group.organisation }}<template v-if="group.location"> · {{ group.location }}</template>
        <span v-if="group.roles[0]!.tag" class="tag-chip" :style="{ '--tag': group.roles[0]!.tag!.color }">{{ group.roles[0]!.tag!.name }}</span>
        <UiTag v-if="group.roles[0]!.mode">{{ capitalize(group.roles[0]!.mode!) }}</UiTag>
      </p>
      <ExperienceRoleDetail :item="group.roles[0]!" :compact="compact" />
      <MediaGallery v-if="!compact && group.roles[0]!.media?.length" class="photos" :items="group.roles[0]!.media" layout="strip" :label="`${group.roles[0]!.role}, ${group.organisation}`" />
      <NuxtLink v-if="!compact && group.roles[0]!.has_page" :to="`/experience/${group.roles[0]!.slug}`" class="label more">Read the full story →</NuxtLink>
    </div>

    <!-- several roles: the organisation is the heading, roles under it, older ones stepped in and dimmed -->
    <div v-else class="entry-body">
      <h3>{{ group.organisation }}</h3>
      <p class="entry-org">
        <template v-if="group.location">{{ group.location }} · </template>{{ group.roles.length }} roles
      </p>
      <ol class="roles">
        <li v-for="(r, i) in group.roles" :id="`exp-${r.id}`" :key="r.id" class="role" :class="{ 'is-older': i > 0 }">
          <div class="role-head">
            <h4>
              <NuxtLink v-if="!compact && r.has_page" :to="`/experience/${r.slug}`" class="role-link">{{ r.role }}</NuxtLink>
              <template v-else>{{ r.role }}</template>
            </h4>
            <span class="label role-when">{{ fmtMonth(r.start) }} → {{ fmtMonth(r.end) }} · {{ spanMonths(r.start, r.end) }}</span>
          </div>
          <p v-if="r.tag || r.mode" class="entry-org">
            <span v-if="r.tag" class="tag-chip" :style="{ '--tag': r.tag.color }">{{ r.tag.name }}</span>
            <UiTag v-if="r.mode">{{ capitalize(r.mode) }}</UiTag>
          </p>
          <ExperienceRoleDetail :item="r" :compact="compact" />
          <MediaGallery v-if="!compact && r.media?.length" class="photos" :items="r.media" layout="strip" :label="`${r.role}, ${group.organisation}`" />
          <NuxtLink v-if="!compact && r.has_page" :to="`/experience/${r.slug}`" class="label more">Read the full story →</NuxtLink>
        </li>
      </ol>
    </div>
  </li>
</template>

<style scoped>
.entry {
  position: relative;
  display: grid;
  grid-template-columns: var(--s-3) 1fr;
  gap: var(--s-2) var(--s-3);
  padding-bottom: var(--s-5);
}
.entry-when { grid-column: 2; display: flex; gap: var(--s-3); flex-wrap: wrap; }
.entry-span { color: var(--c-line); }
.entry-dot {
  grid-column: 1;
  grid-row: 1 / span 2;
  position: relative;
  justify-self: center;
  width: var(--s-2);
  height: var(--s-2);
  margin-top: 0.4em;
  border: var(--b-width) solid var(--c-muted);
  background: var(--c-bg);
}
.entry-dot.is-current { background: var(--c-accent); border-color: var(--c-accent); }
.entry::before {
  content: '';
  position: absolute;
  left: calc(var(--s-3) / 2);
  top: 1.2em;
  bottom: 0;
  border-left: var(--b-dash);
}
.entry:last-child::before { display: none; }
.entry-body { grid-column: 2; min-width: 0; }
.entry-body h3 { font-size: var(--t-lg); }
.entry-org { display: flex; flex-wrap: wrap; align-items: center; gap: var(--s-2); color: var(--c-muted); }
.photos { margin-top: var(--s-3); }
.role-link { color: inherit; text-decoration: none; }
.role-link:hover { color: var(--c-accent); }
.more { display: inline-block; margin-top: var(--s-2); color: var(--c-accent); text-decoration: none; }
.more:hover { text-decoration: underline; text-underline-offset: 0.2em; } /* role photos on /experience; the home tickets (compact) leave them to the TV */

.roles { display: grid; gap: var(--s-4); margin-top: var(--s-3); padding: 0; list-style: none; }
.role { scroll-margin-top: var(--s-8); }
.role-head { display: flex; flex-wrap: wrap; align-items: baseline; justify-content: space-between; gap: var(--s-1) var(--s-3); }
.role-head h4 { font-size: var(--t-md); font-weight: 600; }
.role-when { color: var(--c-muted); }
.role .entry-org { margin-top: var(--s-1); }
/* older roles at the same place: stepped in on a dashed rail, dimmed until you point at them */
.role.is-older {
  margin-left: var(--s-4);
  padding-left: var(--s-3);
  border-left: var(--b-dash);
  opacity: 0.6;
  transition: opacity var(--d-fast) ease;
}
.role.is-older:hover, .role.is-older:focus-within, .role.is-older:target { opacity: 1; }

@media (min-width: 52rem) {
  .entry { grid-template-columns: 13rem var(--s-3) 1fr; }
  .entry-when { grid-column: 1; flex-direction: column; gap: 0; text-align: right; }
  .entry-dot { grid-column: 2; grid-row: 1; }
  .entry-body { grid-column: 3; grid-row: 1; }
  .entry::before { left: calc(13rem + var(--s-3) + var(--s-3) / 2); }
}
</style>
