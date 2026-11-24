<script setup lang="ts">
import { computed, onMounted } from 'vue'
import { useRoute } from 'vue-router'
import { catalog, getBySlug, refresh } from '@/data/catalogStore'
import { isAdmin } from '@/data/adminSession'
import { contactHref, formatPrice, safeImageSrc } from '@/utils/format'

const route = useRoute()
const product = computed(() => {
  const p = getBySlug(String(route.params.slug))
  return p && (p.visible || isAdmin.value) ? p : undefined
})
const href = computed(() => (product.value ? contactHref(catalog.settings.contact, product.value.name) : ''))

onMounted(() => {
  void refresh()
})
</script>

<template>
  <section>
    <RouterLink to="/" class="back">&larr; All products</RouterLink>

    <div v-if="!product && catalog.status === 'loading'" class="empty" aria-live="polite">
      <p class="muted">Loading&hellip;</p>
    </div>

    <div v-else-if="!product && catalog.status === 'error'" class="empty" role="alert">
      <h2>Could not load this product</h2>
      <p class="muted">{{ catalog.error }}</p>
      <button class="btn btn-blue" type="button" @click="refresh()">Try again</button>
    </div>

    <div v-else-if="!product" class="empty">
      <h2>Product not found</h2>
      <RouterLink to="/" class="btn btn-blue">Back to products</RouterLink>
    </div>

    <article v-else class="detail">
      <div class="detail-media">
        <img v-if="safeImageSrc(product.image)" :src="safeImageSrc(product.image)" :alt="product.name" />
      </div>
      <div>
        <h1>{{ product.name }}</h1>
        <p class="price">{{ formatPrice(product.priceCents, catalog.settings.currency) }}</p>
        <p v-if="product.stock <= 0" class="muted">Currently sold out</p>
        <p v-else-if="product.stock <= 3" class="muted">Only {{ product.stock }} left</p>
        <p v-else class="muted">In stock</p>
        <p class="desc">{{ product.description }}</p>
        <a v-if="href" class="btn" :href="href">Ask about this item</a>
      </div>
    </article>
  </section>
</template>
