<script setup lang="ts">
import { onMounted, ref } from "vue";
import { RouterLink } from "vue-router";
import { getFilterOptions, listCategories, listProducts } from "@/api/products";
import { useSeo } from "@/composables/useSeo";
import { useUiStore } from "@/stores/ui";
import type { Category, Product } from "@/types/models";
import BaseButton from "@/components/ui/BaseButton.vue";
import ProductGrid from "@/components/product/ProductGrid.vue";

const appName = import.meta.env.VITE_APP_NAME ?? "Your Store";
const ui = useUiStore();

useSeo({
  title: "Home",
  description: "Quality everyday clothing with a simple checkout.",
});

const featured = ref<Product[]>([]);
const newest = ref<Product[]>([]);
const categories = ref<Category[]>([]);
const loading = ref(true);

const perks = [
  { title: "Guest checkout", text: "No account needed to place an order." },
  {
    title: "Simple returns",
    text: "Changed your mind? Start a return online.",
  },
  { title: "Secure payment", text: "Your payment details are handled safely." },
];

onMounted(async () => {
  try {
    const [f, n, c] = await Promise.all([
      listProducts({ featured: true, limit: 4 }),
      listProducts({ sort: "newest", limit: 4 }),
      listCategories(),
      getFilterOptions().catch(() => null), // warms the cache for the shop page
    ]);
    featured.value = f.data;
    newest.value = n.data;
    categories.value = c;
  } catch {
    ui.toastError(
      "Could not load products",
      "Please refresh the page to try again.",
    );
  } finally {
    loading.value = false;
  }
});
</script>

<template>
  <div>
    <section class="hero">
      <div class="container hero-inner">
        <p class="eyebrow">New season</p>
        <h1 class="hero-title">Clothing made to be worn every day.</h1>
        <p class="hero-text">
          Honest fabrics, simple cuts and a checkout that does not get in your
          way. Welcome to {{ appName }}.
        </p>
        <div class="hero-actions">
          <BaseButton to="/products" size="lg" class="hero-cta"
            >Shop all</BaseButton
          >
          <BaseButton to="/products?sort=newest" size="lg" variant="secondary"
            >New arrivals</BaseButton
          >
        </div>
      </div>
    </section>

    <section class="container section">
      <h2 class="section-title">Shop by category</h2>
      <ul class="cats">
        <li v-for="c in categories" :key="c.id">
          <RouterLink :to="`/products?category=${c.slug}`" class="cat">
            <span class="cat-name">{{ c.name }}</span>
            <span v-if="c.description" class="cat-desc">{{
              c.description
            }}</span>
          </RouterLink>
        </li>
      </ul>
    </section>

    <section class="container section">
      <div class="section-head">
        <h2 class="section-title">Featured</h2>
        <RouterLink to="/products?sort=popular" class="more"
          >View all</RouterLink
        >
      </div>
      <ProductGrid
        :products="featured"
        :loading="loading"
        :skeleton-count="4"
      />
    </section>

    <section class="container section">
      <div class="section-head">
        <h2 class="section-title">Just in</h2>
        <RouterLink to="/products?sort=newest" class="more"
          >View all</RouterLink
        >
      </div>
      <ProductGrid :products="newest" :loading="loading" :skeleton-count="4" />
    </section>

    <section class="perks">
      <ul class="container perks-grid">
        <li v-for="p in perks" :key="p.title">
          <h3 class="perk-title">{{ p.title }}</h3>
          <p class="perk-text">{{ p.text }}</p>
        </li>
      </ul>
    </section>
  </div>
</template>

<style scoped>
.hero {
  background: var(--color-primary);
  color: var(--color-text-inverse);
}
.hero-inner {
  padding-block: var(--space-9);
  max-width: 820px;
  margin-inline: 0;
}
.eyebrow {
  font-size: var(--text-sm);
  text-transform: uppercase;
  letter-spacing: 0.1em;
  color: #fdba74;
  margin-bottom: var(--space-3);
}
.hero-title {
  font-size: var(--text-4xl);
  line-height: 1.1;
}
.hero-text {
  margin-top: var(--space-4);
  font-size: var(--text-lg);
  color: #d4d4d0;
  max-width: 560px;
}
.hero-actions {
  margin-top: var(--space-6);
  display: flex;
  gap: var(--space-3);
  flex-wrap: wrap;
}
.hero-cta {
  background: var(--color-bg);
  color: var(--color-text);
}
.hero-cta:hover:not(:disabled) {
  background: var(--color-surface-2);
}

.section {
  padding-top: var(--space-8);
}
.section-head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
}
.section-title {
  margin-bottom: var(--space-5);
}
.more {
  font-size: var(--text-sm);
  font-weight: 500;
  text-decoration: underline;
  text-underline-offset: 3px;
}

.cats {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: var(--space-3);
}
.cat {
  display: flex;
  flex-direction: column;
  justify-content: flex-end;
  min-height: 110px;
  padding: var(--space-4);
  background: var(--color-surface);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  transition:
    background var(--transition-fast),
    border-color var(--transition-fast);
}
.cat:hover {
  background: var(--color-surface-2);
  border-color: var(--color-primary);
}
.cat-name {
  font-weight: 600;
}
.cat-desc {
  font-size: var(--text-xs);
  color: var(--color-text-muted);
}

.perks {
  margin-top: var(--space-8);
  background: var(--color-surface);
  border-block: 1px solid var(--color-border);
}
.perks-grid {
  display: grid;
  gap: var(--space-5);
  padding-block: var(--space-7);
}
.perk-title {
  font-size: var(--text-base);
}
.perk-text {
  margin-top: var(--space-1);
  font-size: var(--text-sm);
  color: var(--color-text-muted);
}

@media (min-width: 768px) {
  .hero-title {
    font-size: 3.5rem;
  }
  .cats {
    grid-template-columns: repeat(5, 1fr);
  }
  .perks-grid {
    grid-template-columns: repeat(3, 1fr);
  }
}
</style>
