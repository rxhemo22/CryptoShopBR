<script setup lang="ts">
import { computed } from 'vue'
import { vReveal } from '@/composables/useReveal'
import { catalog } from '@/data/catalogStore'
import { safeImageSrc } from '@/utils/format'

const features = computed(() => catalog.settings.home.features.map((f) => ({ ...f, img: safeImageSrc(f.image) })))
</script>

<template>
  <section v-if="features.length" class="features" aria-label="Features">
    <div class="container">
      <article v-for="(f, i) in features" :key="i" class="feature" :class="{ flip: i % 2 === 1, 'no-img': !f.img }">
        <div v-if="f.img" v-reveal class="feature-media">
          <img :src="f.img" :alt="f.title" loading="lazy" />
        </div>
        <div v-reveal="120" class="feature-copy">
          <h2>{{ f.title }}</h2>
          <p v-if="f.text">{{ f.text }}</p>
        </div>
      </article>
    </div>
  </section>
</template>
