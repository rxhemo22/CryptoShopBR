<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { catalog } from '@/data/catalogStore'
import { safeImageSrc } from '@/utils/format'
import { scrollToShop } from '@/utils/scroll'

const hero = computed(() => catalog.settings.home.hero)
const words = computed(() => (hero.value.headline || catalog.settings.storeName || 'TCA Store').trim().split(/\s+/))
const subline = computed(() => hero.value.subline || catalog.settings.tagline)
// A photo uploaded in Page content wins; otherwise the default photo in /public is used.
const image = computed(() => safeImageSrc(hero.value.image) || '/home.webp')

const bg = ref<HTMLElement | null>(null)
let raf = 0
function onScroll() {
  if (raf) return
  raf = requestAnimationFrame(() => {
    raf = 0
    const y = Math.min(window.scrollY, 900)
    if (bg.value) bg.value.style.transform = `translate3d(0, ${y * 0.22}px, 0)`
  })
}
onMounted(() => {
  if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    window.addEventListener('scroll', onScroll, { passive: true })
  }
})
onBeforeUnmount(() => {
  window.removeEventListener('scroll', onScroll)
  cancelAnimationFrame(raf)
})
</script>

<template>
  <section class="hero" aria-labelledby="hero-title">
    <div ref="bg" class="hero-bg" aria-hidden="true"><img :src="image" alt="" fetchpriority="high" decoding="async" /></div>
    <div class="hero-shade" aria-hidden="true"></div>
    <div class="container hero-inner">
      <h1 id="hero-title">
        <span
          v-for="(w, i) in words"
          :key="i"
          class="word"
          :class="{ 'gold-text': words.length > 1 && i === words.length - 1 }"
          :style="{ '--w': i }"
          >{{ w }}</span
        >
      </h1>
      <p v-if="subline" class="hero-lead">{{ subline }}</p>
      <div class="hero-actions">
        <button class="btn btn-gold" type="button" @click="scrollToShop">{{ hero.buttonLabel || 'Shop now' }}</button>
        <RouterLink to="/order" class="btn btn-dark">Track an order</RouterLink>
      </div>
    </div>
  </section>
</template>

<style scoped>
/* Lifts the headline and buttons about 40 px above where they were.
   Smaller top padding = higher; bigger top padding = lower. */
.hero-inner {
  padding-top: 50px;
  padding-bottom: 72px;
}
</style>
