<script setup lang="ts">
import { computed, onMounted, ref } from "vue";
import { RouterLink } from "vue-router";
import {
  adminDeleteProduct,
  adminListProducts,
  adminSetProductActive,
} from "@/api/admin";
import { categoryName, categorySlug, listCategories } from "@/api/products";
import { useUiStore } from "@/stores/ui";
import type { Category, Product } from "@/types/models";
import { formatPrice } from "@/utils/format";
import BaseBadge from "@/components/ui/BaseBadge.vue";
import BaseButton from "@/components/ui/BaseButton.vue";
import BaseModal from "@/components/ui/BaseModal.vue";
import SkeletonBlock from "@/components/ui/SkeletonBlock.vue";

const ui = useUiStore();

const products = ref<Product[]>([]);
const categories = ref<Category[]>([]);
const loading = ref(true);
const error = ref("");

const search = ref("");
const categoryFilter = ref("");
const statusFilter = ref("");

const busyId = ref("");
const toDelete = ref<Product | null>(null);
const deleting = ref(false);
const confirmOpen = computed({
  get: () => !!toDelete.value,
  set: (value: boolean) => {
    if (!value) toDelete.value = null;
  },
});

async function load() {
  loading.value = true;
  error.value = "";
  try {
    const [p, c] = await Promise.all([
      adminListProducts(),
      listCategories().catch(() => []),
    ]);
    products.value = p;
    categories.value = c;
  } catch {
    error.value = "We could not load the products. Please try again.";
  } finally {
    loading.value = false;
  }
}

const filtered = computed(() => {
  const q = search.value.trim().toLowerCase();
  return products.value.filter((p) => {
    const matchesSearch =
      !q ||
      p.name.toLowerCase().includes(q) ||
      p.slug.includes(q) ||
      p.variants.some((v) => v.sku.toLowerCase().includes(q));
    const matchesCategory =
      !categoryFilter.value || categorySlug(p) === categoryFilter.value;
    const matchesStatus =
      !statusFilter.value ||
      (statusFilter.value === "active" ? p.isActive : !p.isActive);
    return matchesSearch && matchesCategory && matchesStatus;
  });
});

function totalStock(p: Product): number {
  return p.variants.reduce((sum, v) => sum + v.stock, 0);
}

async function toggleActive(p: Product) {
  busyId.value = p.id;
  try {
    const updated = await adminSetProductActive(p.id, !p.isActive);
    const index = products.value.findIndex((x) => x.id === p.id);
    if (index !== -1) products.value[index] = updated;
    ui.toastSuccess(
      updated.isActive
        ? "Product is now visible"
        : "Product hidden from the shop",
      p.name,
    );
  } catch {
    ui.toastError("Could not update the product", "Please try again.");
  } finally {
    busyId.value = "";
  }
}

async function confirmDelete() {
  const target = toDelete.value;
  if (!target) return;
  deleting.value = true;
  try {
    await adminDeleteProduct(target.id);
    products.value = products.value.filter((p) => p.id !== target.id);
    ui.toastSuccess("Product deleted", target.name);
    toDelete.value = null;
  } catch {
    ui.toastError("Could not delete the product", "Please try again.");
  } finally {
    deleting.value = false;
  }
}

onMounted(load);
</script>

<template>
  <div>
    <header class="adm-head">
      <div>
        <h1>Products</h1>
        <p class="adm-sub">Add, edit, hide or remove products.</p>
      </div>
      <BaseButton to="/admin/products/new">Add product</BaseButton>
    </header>

    <div v-if="loading" class="adm-skel" aria-busy="true">
      <SkeletonBlock
        v-for="n in 5"
        :key="n"
        height="56px"
        radius="var(--radius-md)"
      />
    </div>

    <div v-else-if="error" class="adm-state" role="alert">
      <p>{{ error }}</p>
      <BaseButton @click="load">Try again</BaseButton>
    </div>

    <template v-else>
      <div class="adm-toolbar">
        <input
          v-model="search"
          type="search"
          class="adm-input"
          placeholder="Search name, slug or SKU"
          aria-label="Search products"
        />
        <select
          v-model="categoryFilter"
          class="adm-input"
          aria-label="Filter by category"
        >
          <option value="">All categories</option>
          <option v-for="c in categories" :key="c.id" :value="c.slug">
            {{ c.name }}
          </option>
        </select>
        <select
          v-model="statusFilter"
          class="adm-input"
          aria-label="Filter by status"
        >
          <option value="">Any status</option>
          <option value="active">Visible</option>
          <option value="hidden">Hidden</option>
        </select>
      </div>

      <div v-if="filtered.length === 0" class="adm-state">
        <p>No products match your filters.</p>
      </div>

      <div v-else class="adm-table-wrap">
        <table class="adm-table">
          <thead>
            <tr>
              <th>Product</th>
              <th>Category</th>
              <th class="num">Price</th>
              <th class="num">Stock</th>
              <th>Status</th>
              <th><span class="sr-only">Actions</span></th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="p in filtered" :key="p.id">
              <td>
                <div class="adm-cell">
                  <img
                    v-if="p.images[0]"
                    :src="p.images[0].url"
                    alt=""
                    class="adm-thumb"
                  />
                  <div>
                    <RouterLink
                      :to="`/admin/products/${p.id}/edit`"
                      class="adm-strong"
                      >{{ p.name }}</RouterLink
                    >
                    <p class="adm-muted">
                      {{ p.variants.length }}
                      {{ p.variants.length === 1 ? "variant" : "variants" }}
                    </p>
                  </div>
                </div>
              </td>
              <td>{{ categoryName(p, categories) }}</td>
              <td class="num">{{ formatPrice(p.basePrice) }}</td>
              <td class="num">{{ totalStock(p) }}</td>
              <td>
                <BaseBadge :tone="p.isActive ? 'success' : 'neutral'">{{
                  p.isActive ? "Visible" : "Hidden"
                }}</BaseBadge>
                <BaseBadge v-if="p.isFeatured" tone="info">Featured</BaseBadge>
              </td>
              <td>
                <div class="adm-actions">
                  <RouterLink
                    :to="`/admin/products/${p.id}/edit`"
                    class="adm-link"
                    >Edit</RouterLink
                  >
                  <button
                    type="button"
                    class="adm-link"
                    :disabled="busyId === p.id"
                    @click="toggleActive(p)"
                  >
                    {{ p.isActive ? "Hide" : "Show" }}
                  </button>
                  <button
                    type="button"
                    class="adm-link danger"
                    @click="toDelete = p"
                  >
                    Delete
                  </button>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <p class="adm-count">
        {{ filtered.length }} of {{ products.length }} products
      </p>
    </template>

    <BaseModal v-model="confirmOpen" title="Delete product">
      <p>
        Delete <strong>{{ toDelete?.name }}</strong>? This cannot be undone. If
        you only want to take it off the shop for now, use “Hide” instead.
      </p>
      <template #footer>
        <BaseButton variant="secondary" @click="toDelete = null"
          >Cancel</BaseButton
        >
        <BaseButton variant="danger" :loading="deleting" @click="confirmDelete"
          >Delete</BaseButton
        >
      </template>
    </BaseModal>
  </div>
</template>
