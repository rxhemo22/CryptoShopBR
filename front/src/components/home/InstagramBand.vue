<script setup lang="ts">
import { computed } from 'vue'
import { vReveal } from '@/composables/useReveal'
import { catalog } from '@/data/catalogStore'

const handle = computed(() => catalog.settings.home.instagram)
</script>

<template>
  <section v-if="handle" v-reveal class="insta" aria-label="Instagram">
    <a :href="`https://www.instagram.com/${handle}`" target="_blank" rel="noopener noreferrer">@{{ handle }}</a>
  </section>
</template>
