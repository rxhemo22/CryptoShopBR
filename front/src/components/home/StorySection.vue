<script setup lang="ts">
import { computed } from 'vue'
import { vReveal } from '@/composables/useReveal'
import { catalog } from '@/data/catalogStore'
import { safeImageSrc } from '@/utils/format'

const story = computed(() => catalog.settings.home.story)
const img = computed(() => safeImageSrc(story.value.image))
</script>

<template>
  <section v-if="story.title || story.text" class="story" aria-label="About us">
    <div class="container story-grid" :class="{ 'no-img': !img }">
      <div v-if="img" v-reveal class="story-media"><img :src="img" alt="" loading="lazy" /></div>
      <div v-reveal="120" class="story-copy">
        <h2 v-if="story.title">{{ story.title }}</h2>
        <p v-if="story.text">{{ story.text }}</p>
      </div>
    </div>
  </section>
</template>
