<script setup lang="ts">
import { computed, onMounted, ref, watch } from "vue";
import { useRoute, useRouter } from "vue-router";
import type { LocationQueryRaw } from "vue-router";
import { getFilterOptions, listCategories, listProducts } from "@/api/products";
import type { FilterOptions } from "@/api/products";
import { useSeo } from "@/composables/useSeo";
import type { Category, Product } from "@/types/models";
import type { PaginationMeta, ProductListQuery } from "@/types/api";
import BaseButton from "@/components/ui/BaseButton.vue";
import FilterPanel from "@/components/product/FilterPanel.vue";
import ProductGrid from "@/components/product/ProductGrid.vue";
import SortSelect from "@/components/product/SortSelect.vue";

const PAGE_SIZE = 9;
const SORTS = ["price_asc", "price_desc", "newest", "popular"];

const route = useRoute();
const router = useRouter();

// ─── URL <-> query state ──────────────────────────────────────────────────────
function str(value: unknown): string | undefined {
  const v = Array.isArray(value) ? value[0] : value;
  return typeof v === "string" && v !== "" ? v : undefined;
}

function num(value: unknown): number | undefined {
  const s = str(value);
  if (s === undefined) return undefined;
  const n = Number(s);
  return Number.isFinite(n) ? n : undefined;
}

const query = computed<ProductListQuery>(() => {
  const sort = str(route.query.sort);
  return {
    page: Math.max(1, num(route.query.page) ?? 1),
    limit: PAGE_SIZE,
    category: str(route.query.category),
    search: str(route.query.search),
    minPrice: num(route.query.minPrice),
    maxPrice: num(route.query.maxPrice),
    size: str(route.query.size),
    color: str(route.query.color),
    sort:
      sort && SORTS.includes(sort)
        ? (sort as ProductListQuery["sort"])
        : "newest",
  };
});

function pushQuery(q: ProductListQuery) {
  const out: LocationQueryRaw = {};
  if (q.search) out.search = q.search;
  if (q.category) out.category = q.category;
  if (q.size) out.size = q.size;
  if (q.color) out.color = q.color;
  if (q.minPrice !== undefined) out.minPrice = String(q.minPrice);
  if (q.maxPrice !== undefined) out.maxPrice = String(q.maxPrice);
  if (q.sort && q.sort !== "newest") out.sort = q.sort;
  if (q.page && q.page > 1) out.page = String(q.page);
  router.push({ query: out });
}

const filters = computed<ProductListQuery>({
  get: () => query.value,
  set: (value) => pushQuery(value),
});

const sort = computed<string>({
  get: () => query.value.sort ?? "newest",
  set: (value) =>
    pushQuery({
      ...query.value,
      sort: value as ProductListQuery["sort"],
      page: undefined,
    }),
});

// ─── Search box ───────────────────────────────────────────────────────────────
const searchText = ref("");
watch(
  () => query.value.search,
  (value) => {
    searchText.value = value ?? "";
  },
  { immediate: true },
);

function submitSearch() {
  pushQuery({
    ...query.value,
    search: searchText.value.trim() || undefined,
    page: undefined,
  });
}

// ─── Data ─────────────────────────────────────────────────────────────────────
const products = ref<Product[]>([]);
const meta = ref<PaginationMeta | null>(null);
const loading = ref(true);
const error = ref("");

const categories = ref<Category[]>([]);
const options = ref<FilterOptions>({ sizes: [], colors: [] });
const showFilters = ref(false);

let requestId = 0;

async function load() {
  if (route.name !== "products") return;
  const id = ++requestId;
  loading.value = true;
  error.value = "";
  try {
    const res = await listProducts(query.value);
    if (id !== requestId) return;
    products.value = res.data;
    meta.value = res.meta;
  } catch {
    if (id !== requestId) return;
    error.value = "We could not load the products. Please try again.";
  } finally {
    if (id === requestId) loading.value = false;
  }
}

watch(query, load, { immediate: true });

onMounted(async () => {
  try {
    const [c, o] = await Promise.all([listCategories(), getFilterOptions()]);
    categories.value = c;
    options.value = o;
  } catch {
    // Filters are optional. The product list still works without them.
  }
});

function goToPage(page: number) {
  pushQuery({ ...query.value, page });
}

// ─── Heading / SEO ────────────────────────────────────────────────────────────
const heading = computed(() => {
  if (query.value.search) return `Results for “${query.value.search}”`;
  const cat = categories.value.find((c) => c.slug === query.value.category);
  return cat ? cat.name : "All products";
});

useSeo(() => ({
  title: heading.value,
  description: "Browse our full range of everyday clothing and accessories.",
}));
</script>

<template>
  <div class="view container">
    <header class="top">
      <div>
        <h1>{{ heading }}</h1>
        <p v-if="meta && !loading" class="count">
          {{ meta.total }} {{ meta.total === 1 ? "product" : "products" }}
        </p>
      </div>

      <form class="search" role="search" @submit.prevent="submitSearch">
        <label class="sr-only" for="shop-search">Search products</label>
        <input
          id="shop-search"
          v-model="searchText"
          type="search"
          placeholder="Search products"
        />
        <BaseButton type="submit" variant="secondary" size="sm"
          >Search</BaseButton
        >
      </form>
    </header>

    <div class="toolbar">
      <BaseButton
        variant="secondary"
        size="sm"
        class="filter-toggle"
        @click="showFilters = !showFilters"
      >
        {{ showFilters ? "Hide filters" : "Filters" }}
      </BaseButton>
      <div class="sort"><SortSelect v-model="sort" /></div>
    </div>

    <div class="layout">
      <div class="filters" :class="{ open: showFilters }">
        <FilterPanel
          v-model="filters"
          :categories="categories"
          :sizes="options.sizes"
          :colors="options.colors"
        />
      </div>

      <div class="results">
        <div v-if="error" class="error" role="alert">
          <p>{{ error }}</p>
          <BaseButton size="sm" @click="load">Try again</BaseButton>
        </div>

        <template v-else>
          <ProductGrid
            :products="products"
            :loading="loading"
            :columns="3"
            :skeleton-count="6"
          >
            <template #empty>
              <p class="empty-title">No products match your filters.</p>
              <p>Try removing a filter or searching for something else.</p>
            </template>
          </ProductGrid>

          <nav
            v-if="meta && meta.totalPages > 1 && !loading"
            class="pager"
            aria-label="Pagination"
          >
            <BaseButton
              variant="secondary"
              size="sm"
              :disabled="!meta.hasPrev"
              @click="goToPage(meta.page - 1)"
            >
              Previous
            </BaseButton>
            <span class="page-info"
              >Page {{ meta.page }} of {{ meta.totalPages }}</span
            >
            <BaseButton
              variant="secondary"
              size="sm"
              :disabled="!meta.hasNext"
              @click="goToPage(meta.page + 1)"
            >
              Next
            </BaseButton>
          </nav>
        </template>
      </div>
    </div>
  </div>
</template>

<style scoped>
.top {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
  margin-bottom: var(--space-5);
}
.count {
  margin-top: var(--space-1);
  color: var(--color-text-muted);
  font-size: var(--text-sm);
}

.search {
  display: flex;
  gap: var(--space-2);
}
.search input {
  flex: 1;
  min-width: 0;
  padding: 0.5rem 0.8rem;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
}
.search input:focus {
  outline: none;
  border-color: var(--color-primary);
}

.toolbar {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: var(--space-3);
  margin-bottom: var(--space-5);
  padding-bottom: var(--space-4);
  border-bottom: 1px solid var(--color-border);
}
.sort {
  min-width: 190px;
}

.layout {
  display: grid;
  gap: var(--space-5);
}
.filters {
  display: none;
}
.filters.open {
  display: block;
  padding-bottom: var(--space-4);
  border-bottom: 1px solid var(--color-border);
}

.error {
  padding: var(--space-6);
  text-align: center;
  background: var(--color-danger-bg);
  color: var(--color-danger);
  border-radius: var(--radius-md);
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--space-3);
}
.empty-title {
  font-weight: 600;
  color: var(--color-text);
  margin-bottom: var(--space-1);
}

.pager {
  margin-top: var(--space-7);
  display: flex;
  align-items: center;
  justify-content: center;
  gap: var(--space-4);
}
.page-info {
  font-size: var(--text-sm);
  color: var(--color-text-muted);
}

@media (min-width: 768px) {
  .top {
    flex-direction: row;
    align-items: flex-end;
    justify-content: space-between;
  }
  .search {
    width: 320px;
  }
}

@media (min-width: 900px) {
  .layout {
    grid-template-columns: 220px 1fr;
    gap: var(--space-7);
  }
  .filters {
    display: block;
  }
  .filter-toggle {
    display: none;
  }
  .toolbar {
    justify-content: flex-end;
  }
}
</style>
