<script setup lang="ts">
import type { Product } from "@/types/models";
import ProductCard from "./ProductCard.vue";
import SkeletonBlock from "@/components/ui/SkeletonBlock.vue";

withDefaults(
  defineProps<{
    products: Product[];
    loading?: boolean;
    columns?: 3 | 4;
    skeletonCount?: number;
  }>(),
  { loading: false, columns: 4, skeletonCount: 8 },
);
</script>

<template>
  <div v-if="loading" class="grid" :class="`cols-${columns}`" aria-busy="true">
    <div v-for="n in skeletonCount" :key="n" class="skel">
      <div class="skel-media"><SkeletonBlock height="100%" radius="0" /></div>
      <SkeletonBlock width="70%" />
      <SkeletonBlock width="30%" />
    </div>
  </div>

  <div v-else-if="products.length === 0" class="empty">
    <slot name="empty">No products found.</slot>
  </div>

  <div v-else class="grid" :class="`cols-${columns}`">
    <ProductCard v-for="p in products" :key="p.id" :product="p" />
  </div>
</template>

<style scoped>
.grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: var(--space-5) var(--space-4);
}
@media (min-width: 768px) {
  .grid.cols-3,
  .grid.cols-4 {
    grid-template-columns: repeat(3, 1fr);
  }
  .grid {
    gap: var(--space-6) var(--space-5);
  }
}
@media (min-width: 1100px) {
  .grid.cols-4 {
    grid-template-columns: repeat(4, 1fr);
  }
}
.skel {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
}
.skel-media {
  aspect-ratio: 4 / 5;
  border-radius: var(--radius-md);
  overflow: hidden;
  margin-bottom: var(--space-1);
}
.empty {
  padding: var(--space-8) var(--space-4);
  text-align: center;
  color: var(--color-text-muted);
}
</style>
