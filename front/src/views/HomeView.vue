<script setup lang="ts">
import { computed, onMounted } from 'vue'
import { useRoute } from 'vue-router'
import ProductCard from '@/components/ProductCard.vue'
import { catalog, refresh, searchProducts } from '@/data/catalogStore'
import { isAdmin } from '@/data/adminSession'

const route = useRoute()
const query = computed(() => (typeof route.query.q === 'string' ? route.query.q : ''))
const results = computed(() => searchProducts(query.value))
const total = computed(() => searchProducts('').length)

onMounted(() => {
  void refresh() // always show fresh data when the home page opens
})
</script>

<template>
  <section>
    <div class="hero">
      <h1>{{ catalog.settings.tagline || catalog.settings.storeName }}</h1>
    </div>

    <div v-if="total === 0 && catalog.status === 'loading'" class="empty" aria-live="polite">
      <p class="muted">Loading products&hellip;</p>
    </div>

    <div v-else-if="total === 0 && catalog.status === 'error'" class="empty" role="alert">
      <h2>Could not load products</h2>
      <p class="muted">{{ catalog.error }}</p>
      <button class="btn btn-blue" type="button" @click="refresh()">Try again</button>
    </div>

    <div v-else-if="total === 0" class="empty">
      <h2>Nothing here yet</h2>
      <p class="muted">Products will appear here soon.</p>
      <RouterLink v-if="isAdmin" to="/admin" class="btn btn-blue">Add your first product</RouterLink>
    </div>

    <div v-else-if="results.length === 0" class="empty">
      <h2>No match for "{{ query }}"</h2>
      <p class="muted">Try fewer or different words.</p>
      <RouterLink to="/" class="btn btn-blue">Show all products</RouterLink>
    </div>

    <template v-else>
      <p class="count muted" aria-live="polite">
        {{ query ? `${results.length} of ${total}` : total }} product{{ results.length === 1 ? '' : 's' }}
      </p>
      <div class="grid">
        <ProductCard v-for="(p, i) in results" :key="p.id" :product="p" :index="i" />
      </div>
    </template>
  </section>
</template>
