<template>
  <div class="shell">
    <LoadScreen />
    <a href="#main" class="skip-link">Skip to content</a>
    <SiteNav />
    <main id="main">
      <slot />
    </main>
    <SiteFooter />
  </div>
</template>

<style scoped>
.shell { display: flex; flex-direction: column; min-height: 100vh; }
main { flex: 1; }
</style>
