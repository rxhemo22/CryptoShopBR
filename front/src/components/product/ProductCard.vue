<script setup lang="ts">
import { computed } from "vue";
import { RouterLink } from "vue-router";
import type { Product } from "@/types/models";
import { discountPercent, formatPrice } from "@/utils/format";
import BaseBadge from "@/components/ui/BaseBadge.vue";

const props = defineProps<{ product: Product }>();

const inStock = computed(() => props.product.variants.some((v) => v.stock > 0));
const percent = computed(() =>
  props.product.compareAtPrice
    ? discountPercent(props.product.compareAtPrice, props.product.basePrice)
    : 0,
);
const primary = computed(() => props.product.images[0]);
const secondary = computed(() => props.product.images[1]);

const swatches = computed(() => {
  const seen = new Map<string, string>();
  for (const v of props.product.variants) {
    if (v.color && v.colorHex && !seen.has(v.color))
      seen.set(v.color, v.colorHex);
  }
  return [...seen].map(([name, hex]) => ({ name, hex }));
});
</script>

<template>
  <RouterLink :to="`/products/${product.slug}`" class="card">
    <div class="media">
      <img
        v-if="primary"
        :src="primary.url"
        :alt="primary.alt ?? product.name"
        class="img img-primary"
        loading="lazy"
      />
      <img
        v-if="secondary"
        :src="secondary.url"
        alt=""
        class="img img-secondary"
        loading="lazy"
      />
      <div class="badges">
        <BaseBadge v-if="!inStock">Sold out</BaseBadge>
        <BaseBadge v-else-if="percent > 0" tone="accent"
          >-{{ percent }}%</BaseBadge
        >
      </div>
    </div>

    <div class="info">
      <h3 class="name">{{ product.name }}</h3>
      <p class="price">
        <span>{{ formatPrice(product.basePrice) }}</span>
        <s v-if="product.compareAtPrice && percent > 0" class="compare">
          {{ formatPrice(product.compareAtPrice) }}
        </s>
      </p>
      <ul
        v-if="swatches.length > 1"
        class="swatches"
        :aria-label="`${swatches.length} colors`"
      >
        <li
          v-for="s in swatches"
          :key="s.name"
          class="swatch"
          :style="{ background: s.hex }"
          :title="s.name"
        />
      </ul>
    </div>
  </RouterLink>
</template>

<style scoped>
.card {
  display: block;
}
.media {
  position: relative;
  aspect-ratio: 4 / 5;
  overflow: hidden;
  background: var(--color-surface);
  border-radius: var(--radius-md);
}
.img {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
  transition:
    opacity var(--transition-base),
    transform var(--transition-base);
}
.img-secondary {
  opacity: 0;
}
@media (hover: hover) {
  .card:hover .img-secondary {
    opacity: 1;
  }
  .card:hover .img-primary {
    transform: scale(1.02);
  }
}
.badges {
  position: absolute;
  top: var(--space-3);
  left: var(--space-3);
  display: flex;
  gap: var(--space-2);
}
.info {
  padding-top: var(--space-3);
}
.name {
  font-size: var(--text-base);
  font-weight: 500;
}
.price {
  margin-top: var(--space-1);
  font-size: var(--text-sm);
  display: flex;
  gap: var(--space-2);
}
.compare {
  color: var(--color-text-muted);
}
.swatches {
  display: flex;
  gap: 6px;
  margin-top: var(--space-2);
}
.swatch {
  width: 12px;
  height: 12px;
  border-radius: 50%;
  border: 1px solid var(--color-border);
}
</style>
