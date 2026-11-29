<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import ProductCard from '@/components/ProductCard.vue'
import ProductSkeleton from '@/components/shop/ProductSkeleton.vue'
import { catalog, refresh, searchProducts } from '@/data/catalogStore'
import { isAdmin } from '@/data/adminSession'
import { activeCategory, categories } from '@/data/shopFilters'

type Sort = 'new' | 'low' | 'high'
const q = ref('')
const sort = ref<Sort>('new')

const total = computed(() => searchProducts('').length)
const results = computed(() => {
  let list = searchProducts(q.value)
  const cat = activeCategory.value.toLowerCase()
  if (cat) list = list.filter((p) => (p.category ?? '').trim().toLowerCase() === cat)
  if (sort.value === 'low') list = [...list].sort((a, b) => a.priceCents - b.priceCents)
  else if (sort.value === 'high') list = [...list].sort((a, b) => b.priceCents - a.priceCents)
  return list
})
const filtered = computed(() => q.value !== '' || activeCategory.value !== '')
const heading = computed(() => activeCategory.value || 'All products')

function reset() {
  q.value = ''
  activeCategory.value = ''
}

onMounted(() => {
  void refresh() // shows cached products at once, then updates them
})
</script>

<template>
  <section id="shop" class="shop" aria-labelledby="shop-title">
    <div class="container">
      <div class="shop-head">
        <h2 id="shop-title">{{ heading }}</h2>
      </div>

      <div v-if="categories.length >= 2" class="chips" role="group" aria-label="Filter by category">
        <button type="button" class="chip" :aria-pressed="activeCategory === ''" @click="activeCategory = ''">
          All
        </button>
        <button
          v-for="c in categories"
          :key="c.name"
          type="button"
          class="chip"
          :aria-pressed="activeCategory.toLowerCase() === c.name.toLowerCase()"
          @click="activeCategory = c.name"
        >
          {{ c.name }}
        </button>
      </div>

      <div class="shop-tools">
        <div class="tools-row">
          <form class="search" role="search" @submit.prevent>
            <label class="sr-only" for="shop-search">Search products</label>
            <input id="shop-search" v-model="q" type="search" placeholder="Search products" autocomplete="off" />
            <button v-if="q" type="button" class="clear" aria-label="Clear search" @click="q = ''">&times;</button>
          </form>
          <label class="sr-only" for="shop-sort">Sort by</label>
          <select id="shop-sort" v-model="sort" class="select">
            <option value="new">Newest</option>
            <option value="low">Price: low to high</option>
            <option value="high">Price: high to low</option>
          </select>
        </div>
        <p v-if="total > 0" class="count muted" aria-live="polite">
          {{ filtered ? `${results.length} of ${total}` : total }} product{{ results.length === 1 ? '' : 's' }}
        </p>
      </div>

      <div
        v-if="total === 0 && catalog.status === 'loading'"
        class="grid"
        aria-busy="true"
        aria-label="Loading products"
      >
        <ProductSkeleton v-for="n in 8" :key="n" />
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
        <h2>Nothing matches that</h2>
        <p class="muted">Try fewer words or a different category.</p>
        <button class="btn btn-gold" type="button" @click="reset">Show all products</button>
      </div>

      <div v-else class="grid">
        <ProductCard v-for="(p, i) in results" :key="p.id" :product="p" :index="i" />
      </div>
    </div>
  </section>
</template>
