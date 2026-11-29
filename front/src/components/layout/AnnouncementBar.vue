<script setup lang="ts">
import { computed } from 'vue'
import { catalog } from '@/data/catalogStore'

const a = computed(() => catalog.settings.home.announcement)
const show = computed(() => a.value.enabled && a.value.text.trim().length > 0)
const internal = computed(() => a.value.link.startsWith('/'))
const external = computed(() => /^https:\/\//i.test(a.value.link))
</script>

<template>
  <div v-if="show" class="announce" role="region" aria-label="Announcement">
    <RouterLink v-if="internal" :to="a.link">{{ a.text }}</RouterLink>
    <a v-else-if="external" :href="a.link" rel="noopener">{{ a.text }}</a>
    <span v-else>{{ a.text }}</span>
  </div>
</template>
