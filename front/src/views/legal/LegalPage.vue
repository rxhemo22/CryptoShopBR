<script setup lang="ts">
defineProps<{ title: string; updated: string }>()
</script>

<template>
  <article class="legal">
    <h1>{{ title }}</h1>
    <p class="muted small">Last updated: {{ updated }}</p>
    <p class="legal-note">
      Template: complete every highlighted <span class="ph">[placeholder]</span>, have a UK solicitor review it, then
      delete this box.
    </p>
    <slot />
  </article>
</template>
