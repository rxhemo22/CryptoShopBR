<script setup lang="ts">
import type { Product } from '@/types/models'
import { catalog } from '@/data/catalogStore'
import { formatPrice, safeImageSrc } from '@/utils/format'

defineProps<{ product: Product; index: number }>()
</script>

<template>
  <RouterLink class="card" :to="`/product/${product.slug}`" :style="{ '--i': index }">
    <div class="card-media">
      <img v-if="safeImageSrc(product.image)" :src="safeImageSrc(product.image)" :alt="product.name" loading="lazy" />
      <div v-else class="card-ph" aria-hidden="true">&#9825;</div>
      <span v-if="product.stock <= 0" class="badge">Sold out</span>
    </div>
    <div class="card-body">
      <h3>{{ product.name }}</h3>
      <p class="price">{{ formatPrice(product.priceCents, catalog.settings.currency) }}</p>
    </div>
  </RouterLink>
</template>
