<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { catalog, getBySlug, refresh } from '@/data/catalogStore'
import { addToCart, maxQty } from '@/data/cartStore'
import { isAdmin } from '@/data/adminSession'
import { contactHref, formatPrice, safeImageSrc } from '@/utils/format'

const route = useRoute()
const product = computed(() => {
  const p = getBySlug(String(route.params.slug))
  return p && (p.visible || isAdmin.value) ? p : undefined
})
const href = computed(() => (product.value ? contactHref(catalog.settings.contact, product.value.name) : ''))

const qty = ref(1)
const limit = computed(() => (product.value ? Math.max(1, maxQty(product.value)) : 1))
watch(product, () => {
  qty.value = 1
})

const feedback = ref('')
let timer: ReturnType<typeof setTimeout> | undefined
function add() {
  if (!product.value) return
  feedback.value = addToCart(product.value, qty.value)
    ? `Added ${qty.value} to cart`
    : 'That is all we have in stock'
  clearTimeout(timer)
  timer = setTimeout(() => (feedback.value = ''), 2400)
}

onMounted(() => {
  if (catalog.products.length === 0) void refresh()
})
onBeforeUnmount(() => clearTimeout(timer))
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
      <button class="btn btn-gold" type="button" @click="refresh()">Try again</button>
    </div>

    <div v-else-if="!product" class="empty">
      <h2>Product not found</h2>
      <RouterLink to="/" class="btn btn-gold">Back to products</RouterLink>
    </div>

    <article v-else class="detail">
      <div class="detail-media">
        <img v-if="safeImageSrc(product.image)" :src="safeImageSrc(product.image)" :alt="product.name" />
        <div v-else class="card-ph" aria-hidden="true">
          <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
            <rect x="3" y="3" width="18" height="18" rx="2" />
            <circle cx="8.5" cy="8.5" r="1.5" />
            <path d="m21 15-5-5L5 21" />
          </svg>
        </div>
      </div>
      <div>
        <p v-if="product.category" class="eyebrow">{{ product.category }}</p>
        <h1>{{ product.name }}</h1>
        <p class="price">{{ formatPrice(product.priceCents, catalog.settings.currency) }}</p>
        <p v-if="product.stock <= 0" class="muted">Currently sold out</p>
        <p v-else-if="product.stock <= 3" class="muted">Only {{ product.stock }} left in stock</p>
        <p v-else class="muted">In stock</p>
        <p class="desc">{{ product.description }}</p>
        <div class="row-actions" style="align-items: center">
          <div v-if="product.stock > 0" class="qty" aria-label="Quantity">
            <button type="button" aria-label="Decrease quantity" :disabled="qty <= 1" @click="qty = Math.max(1, qty - 1)">
              &minus;
            </button>
            <output aria-live="polite">{{ qty }}</output>
            <button
              type="button"
              aria-label="Increase quantity"
              :disabled="qty >= limit"
              @click="qty = Math.min(limit, qty + 1)"
            >
              +
            </button>
          </div>
          <button v-if="product.stock > 0" class="btn btn-gold" type="button" @click="add">Add to cart</button>
          <RouterLink v-if="feedback" to="/cart" class="btn btn-ghost">View cart</RouterLink>
          <a v-if="href" class="btn btn-ghost" :href="href">Ask about this item</a>
        </div>
        <p v-if="feedback" class="muted" style="margin-top: 10px" role="status">{{ feedback }}</p>
      </div>
    </article>
  </section>
</template>
