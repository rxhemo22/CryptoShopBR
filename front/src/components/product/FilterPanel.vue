<script setup lang="ts">
import { computed } from "vue";
import type { Category } from "@/types/models";
import type { ProductListQuery } from "@/types/api";
import BaseButton from "@/components/ui/BaseButton.vue";

const filters = defineModel<ProductListQuery>({ required: true });

defineProps<{
  categories: Category[];
  sizes: string[];
  colors: Array<{ name: string; hex: string }>;
}>();

function patch(changes: Partial<ProductListQuery>) {
  // Any filter change goes back to page 1
  filters.value = { ...filters.value, ...changes, page: undefined };
}

function setCategory(slug: string | undefined) {
  patch({ category: slug });
}

function toggleSize(size: string) {
  patch({ size: filters.value.size === size ? undefined : size });
}

function toggleColor(name: string) {
  patch({ color: filters.value.color === name ? undefined : name });
}

// Prices are stored in cents; the inputs show whole currency units.
const minValue = computed(() =>
  filters.value.minPrice !== undefined
    ? String(filters.value.minPrice / 100)
    : "",
);
const maxValue = computed(() =>
  filters.value.maxPrice !== undefined
    ? String(filters.value.maxPrice / 100)
    : "",
);

function parseCents(raw: string): number | undefined {
  const text = raw.trim();
  if (text === "") return undefined;
  const n = Number(text);
  if (!Number.isFinite(n) || n < 0) return undefined;
  return Math.round(n * 100);
}

function onMin(e: Event) {
  patch({ minPrice: parseCents((e.target as HTMLInputElement).value) });
}

function onMax(e: Event) {
  patch({ maxPrice: parseCents((e.target as HTMLInputElement).value) });
}

const hasFilters = computed(() => {
  const f = filters.value;
  return !!(
    f.category ||
    f.size ||
    f.color ||
    f.minPrice !== undefined ||
    f.maxPrice !== undefined
  );
});

function clearAll() {
  filters.value = {
    ...filters.value,
    category: undefined,
    size: undefined,
    color: undefined,
    minPrice: undefined,
    maxPrice: undefined,
    page: undefined,
  };
}
</script>

<template>
  <aside class="panel" aria-label="Filters">
    <section class="group">
      <h3 class="title">Category</h3>
      <ul class="list">
        <li>
          <button
            type="button"
            class="opt"
            :class="{ active: !filters.category }"
            @click="setCategory(undefined)"
          >
            All
          </button>
        </li>
        <li v-for="c in categories" :key="c.id">
          <button
            type="button"
            class="opt"
            :class="{ active: filters.category === c.slug }"
            @click="setCategory(c.slug)"
          >
            {{ c.name }}
          </button>
        </li>
      </ul>
    </section>

    <section v-if="sizes.length" class="group">
      <h3 class="title">Size</h3>
      <div class="chips">
        <button
          v-for="s in sizes"
          :key="s"
          type="button"
          class="chip"
          :class="{ active: filters.size === s }"
          :aria-pressed="filters.size === s"
          @click="toggleSize(s)"
        >
          {{ s }}
        </button>
      </div>
    </section>

    <section v-if="colors.length" class="group">
      <h3 class="title">Color</h3>
      <div class="chips">
        <button
          v-for="c in colors"
          :key="c.name"
          type="button"
          class="swatch"
          :class="{ active: filters.color === c.name }"
          :aria-label="c.name"
          :aria-pressed="filters.color === c.name"
          :title="c.name"
          @click="toggleColor(c.name)"
        >
          <span class="dot" :style="{ background: c.hex }" />
        </button>
      </div>
    </section>

    <section class="group">
      <h3 class="title">Price</h3>
      <div class="price-row">
        <label class="price-field">
          <span class="sr-only">Minimum price</span>
          <input
            type="number"
            min="0"
            inputmode="numeric"
            placeholder="Min"
            :value="minValue"
            @change="onMin"
          />
        </label>
        <span aria-hidden="true">–</span>
        <label class="price-field">
          <span class="sr-only">Maximum price</span>
          <input
            type="number"
            min="0"
            inputmode="numeric"
            placeholder="Max"
            :value="maxValue"
            @change="onMax"
          />
        </label>
      </div>
    </section>

    <BaseButton
      v-if="hasFilters"
      variant="secondary"
      size="sm"
      block
      @click="clearAll"
    >
      Clear all filters
    </BaseButton>
  </aside>
</template>

<style scoped>
.panel {
  display: flex;
  flex-direction: column;
  gap: var(--space-6);
}
.title {
  font-size: var(--text-sm);
  text-transform: uppercase;
  letter-spacing: 0.06em;
  color: var(--color-text-muted);
  margin-bottom: var(--space-3);
}
.list {
  display: flex;
  flex-direction: column;
  gap: var(--space-1);
}
.opt {
  padding: 0.3rem 0;
  background: none;
  border: none;
  font-size: var(--text-sm);
  color: var(--color-text-muted);
  text-align: left;
}
.opt:hover {
  color: var(--color-text);
}
.opt.active {
  color: var(--color-text);
  font-weight: 600;
}

.chips {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-2);
}
.chip {
  min-width: 44px;
  padding: 0.4rem 0.7rem;
  font-size: var(--text-sm);
  background: var(--color-bg);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
}
.chip.active {
  background: var(--color-primary);
  border-color: var(--color-primary);
  color: var(--color-text-inverse);
}

.swatch {
  width: 32px;
  height: 32px;
  padding: 3px;
  background: none;
  border: 2px solid transparent;
  border-radius: 50%;
}
.swatch.active {
  border-color: var(--color-primary);
}
.dot {
  display: block;
  width: 100%;
  height: 100%;
  border-radius: 50%;
  border: 1px solid var(--color-border);
}

.price-row {
  display: flex;
  align-items: center;
  gap: var(--space-2);
}
.price-field {
  flex: 1;
}
.price-field input {
  width: 100%;
  padding: 0.5rem 0.6rem;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  font-size: var(--text-sm);
}
.price-field input:focus {
  outline: none;
  border-color: var(--color-primary);
}
</style>
