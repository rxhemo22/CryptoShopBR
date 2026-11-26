<script setup lang="ts">
import { computed } from 'vue'
import { catalog } from '@/data/catalogStore'
import { scrollToShop } from '@/utils/scroll'

// Easy to replace: save your photo as front/public/hero.jpg and set this to '/hero.jpg'.
const HERO_IMAGE = '/hero.svg'

const nameParts = computed(() => {
  const words = (catalog.settings.storeName || 'TCA Store').trim().split(/\s+/)
  return { first: words[0] ?? '', rest: words.slice(1).join(' ') }
})

const lead = computed(
  () => catalog.settings.tagline || 'Discover our latest products, chosen with care and delivered to your door.',
)

const productCount = computed(() => catalog.products.filter((p) => p.visible).length)
</script>

<template>
  <section class="hero" :style="{ '--hero-image': `url(${HERO_IMAGE})` }" aria-labelledby="hero-title">
    <div class="container hero-inner">
      <span class="pill"><span class="dot" aria-hidden="true"></span>Online shop</span>

      <h1 id="hero-title">
        <span>{{ nameParts.first }}</span>
        <span v-if="nameParts.rest" class="gold-text">{{ nameParts.rest }}</span>
      </h1>

      <p class="hero-lead">{{ lead }}</p>

      <div class="hero-actions">
        <button class="btn btn-gold" type="button" @click="scrollToShop">Shop now</button>
        <RouterLink to="/order" class="btn btn-dark">Track an order</RouterLink>
      </div>

      <ul class="hero-stats">
        <li>
          <strong>{{ productCount || '—' }}</strong
          ><span>Products</span>
        </li>
        <li><strong>Secure</strong><span>Checkout</span></li>
        <li><strong>Easy</strong><span>Order tracking</span></li>
      </ul>
    </div>
  </section>
</template>
