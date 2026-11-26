<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import ProductCard from '@/components/ProductCard.vue'
import { catalog, refresh, searchProducts } from '@/data/catalogStore'
import { isAdmin } from '@/data/adminSession'

const q = ref('')
const results = computed(() => searchProducts(q.value))
const total = computed(() => searchProducts('').length)

onMounted(() => {
  void refresh() // always show fresh data when the home page opens
})
</script>

<template>
  <section id="shop" class="shop" aria-labelledby="shop-title">
    <div class="container">
      <div class="shop-head">
        <p class="eyebrow">The collection</p>
        <h2 id="shop-title">All products</h2>
        <p>Browse everything we have in stock.</p>
      </div>

      <div class="shop-tools">
        <form class="search" role="search" @submit.prevent>
          <label class="sr-only" for="shop-search">Search products</label>
          <input id="shop-search" v-model="q" type="search" placeholder="Search products" autocomplete="off" />
          <button v-if="q" type="button" class="clear" aria-label="Clear search" @click="q = ''">&times;</button>
        </form>
        <p v-if="total > 0" class="count muted" aria-live="polite">
          {{ q ? `${results.length} of ${total}` : total }} product{{ results.length === 1 ? '' : 's' }}
        </p>
      </div>

      <div v-if="total === 0 && catalog.status === 'loading'" class="empty" aria-live="polite">
        <p class="muted">Loading products&hellip;</p>
      </div>

      <div v-else-if="total === 0 && catalog.status === 'error'" class="empty" role="alert">
        <h2>Could not load products</h2>
        <p class="muted">{{ catalog.error }}</p>
        <button class="btn btn-gold" type="button" @click="refresh()">Try again</button>
      </div>

      <div v-else-if="total === 0" class="empty">
        <h2>Nothing here yet</h2>
        <p class="muted">Products will appear here soon.</p>
        <RouterLink v-if="isAdmin" to="/admin" class="btn btn-gold">Add your first product</RouterLink>
      </div>

      <div v-else-if="results.length === 0" class="empty">
        <h2>No match for "{{ q }}"</h2>
        <p class="muted">Try fewer or different words.</p>
        <button class="btn btn-gold" type="button" @click="q = ''">Show all products</button>
      </div>

      <div v-else class="grid">
        <ProductCard v-for="(p, i) in results" :key="p.id" :product="p" :index="i" />
      </div>
    </div>
  </section>
</template>
