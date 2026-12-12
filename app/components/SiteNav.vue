<script setup lang="ts">
const open = ref(false)
const route = useRoute()
watch(() => route.fullPath, () => (open.value = false))
const links = [
  { to: '/#work', label: 'Work' },
  { to: '/experience', label: 'Experience' },
  { to: '/blog', label: 'Writing' },
]
</script>

<template>
  <header class="nav">
    <div class="wrap nav-inner">
      <NuxtLink to="/" class="nav-logo" aria-label="Zur, home">
        <img src="/Assets/ZurLogo.png" alt="" width="28" height="28">
        <span class="pixel">Zur</span>
      </NuxtLink>

      <button class="nav-toggle" :aria-expanded="open" aria-controls="nav-menu" @click="open = !open">
        <span class="label">{{ open ? 'Close' : 'Menu' }}</span>
      </button>

      <nav id="nav-menu" class="nav-menu" :class="{ 'is-open': open }" aria-label="Main">
        <ul>
          <li v-for="l in links" :key="l.to">
            <NuxtLink :to="l.to" class="nav-link">{{ l.label }}</NuxtLink>
          </li>
        </ul>
        <UiButton to="/#contact">Contact</UiButton>
      </nav>
    </div>
  </header>
</template>

<style scoped>
.nav {
  position: sticky;
  top: 0;
  z-index: 50;
  height: var(--nav-h);
  border-bottom: var(--b-line);
  background: color-mix(in srgb, var(--c-bg) 88%, transparent);
  backdrop-filter: blur(8px);
}
.nav-inner { display: flex; align-items: center; justify-content: space-between; height: 100%; }
.nav-logo { display: flex; align-items: center; gap: var(--s-2); text-decoration: none; font-size: var(--t-lg); }
.nav-logo img { image-rendering: pixelated; }
.nav-toggle {
  min-height: var(--s-6);
  padding: 0 var(--s-3);
  border: var(--b-line);
  background: none;
  cursor: pointer;
}
.nav-menu {
  position: absolute;
  top: var(--nav-h);
  left: 0;
  right: 0;
  display: none;
  flex-direction: column;
  align-items: flex-start;
  gap: var(--s-3);
  padding: var(--s-4) var(--gutter);
  border-bottom: var(--b-line);
  background: var(--c-bg);
}
.nav-menu.is-open { display: flex; }
.nav-menu ul { display: flex; flex-direction: column; gap: var(--s-2); padding: 0; list-style: none; }
.nav-link {
  font-family: var(--f-mono);
  font-size: var(--t-sm);
  color: var(--c-muted);
  text-decoration: none;
}
.nav-link:hover, .nav-link.router-link-active:not([href*='#']) { color: var(--c-text); }

@media (min-width: 44rem) {
  .nav-toggle { display: none; }
  .nav-menu {
    position: static;
    display: flex;
    flex-direction: row;
    align-items: center;
    gap: var(--s-5);
    padding: 0;
    border: 0;
    background: none;
  }
  .nav-menu ul { flex-direction: row; gap: var(--s-4); }
}
</style>
