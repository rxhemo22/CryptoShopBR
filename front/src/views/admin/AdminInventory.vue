<script setup lang="ts">
import { computed, onMounted, ref } from "vue";
import { RouterLink, useRoute } from "vue-router";
import { adminListProducts, adminUpdateStock, getSettings } from "@/api/admin";
import { useUiStore } from "@/stores/ui";
import BaseBadge from "@/components/ui/BaseBadge.vue";
import BaseButton from "@/components/ui/BaseButton.vue";
import SkeletonBlock from "@/components/ui/SkeletonBlock.vue";

interface Row {
  productId: string;
  product: string;
  sku: string;
  variant: string;
  stock: number;
  draft: string;
  saving: boolean;
}

const route = useRoute();
const ui = useUiStore();

const rows = ref<Row[]>([]);
const threshold = ref(3);
const loading = ref(true);
const error = ref("");

const search = ref("");
const lowOnly = ref(route.query.low === "1");

async function load() {
  loading.value = true;
  error.value = "";
  try {
    const [products, settings] = await Promise.all([
      adminListProducts(),
      getSettings().catch(() => null),
    ]);
    if (settings) threshold.value = settings.lowStockThreshold;
    rows.value = products.flatMap((p) =>
      p.variants.map((v) => ({
        productId: p.id,
        product: p.name,
        sku: v.sku,
        variant: [v.color, v.size].filter(Boolean).join(" · ") || "Default",
        stock: v.stock,
        draft: String(v.stock),
        saving: false,
      })),
    );
  } catch {
    error.value = "We could not load the inventory. Please try again.";
  } finally {
    loading.value = false;
  }
}

type Level = "out" | "low" | "ok";
function level(stock: number): Level {
  if (stock <= 0) return "out";
  return stock <= threshold.value ? "low" : "ok";
}

const filtered = computed(() => {
  const q = search.value.trim().toLowerCase();
  return rows.value.filter((r) => {
    const matches =
      !q ||
      r.product.toLowerCase().includes(q) ||
      r.sku.toLowerCase().includes(q);
    return matches && (!lowOnly.value || level(r.stock) !== "ok");
  });
});

async function save(r: Row) {
  const n = Number(r.draft);
  if (r.draft.trim() === "" || !Number.isInteger(n) || n < 0) {
    ui.toastError("Invalid stock", "Enter a whole number of 0 or more.");
    return;
  }
  r.saving = true;
  try {
    await adminUpdateStock(r.productId, r.sku, n);
    r.stock = n;
    ui.toastSuccess("Stock updated", `${r.product} (${r.variant}): ${n}`);
  } catch {
    ui.toastError("Could not update the stock", "Please try again.");
  } finally {
    r.saving = false;
  }
}

onMounted(load);
</script>

<template>
  <div>
    <header class="adm-head">
      <div>
        <h1>Inventory</h1>
        <p class="adm-sub">
          Edit a number and press Save (or Enter). Low stock is
          {{ threshold }} or fewer.
        </p>
      </div>
    </header>

    <div v-if="loading" class="adm-skel" aria-busy="true">
      <SkeletonBlock
        v-for="n in 6"
        :key="n"
        height="48px"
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
          placeholder="Search product or SKU"
          aria-label="Search inventory"
        />
        <label class="adm-check"
          ><input v-model="lowOnly" type="checkbox" /> Low or out of stock
          only</label
        >
      </div>

      <div v-if="filtered.length === 0" class="adm-state">
        <p>No variants match.</p>
      </div>

      <div v-else class="adm-table-wrap">
        <table class="adm-table">
          <thead>
            <tr>
              <th>Product</th>
              <th>Variant</th>
              <th>SKU</th>
              <th>Status</th>
              <th style="width: 190px">Stock</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="r in filtered" :key="r.sku">
              <td>
                <RouterLink
                  :to="`/admin/products/${r.productId}/edit`"
                  class="adm-strong"
                  >{{ r.product }}</RouterLink
                >
              </td>
              <td>{{ r.variant }}</td>
              <td class="adm-muted">{{ r.sku }}</td>
              <td>
                <BaseBadge
                  :tone="
                    level(r.stock) === 'out'
                      ? 'danger'
                      : level(r.stock) === 'low'
                        ? 'warning'
                        : 'success'
                  "
                >
                  {{
                    level(r.stock) === "out"
                      ? "Out of stock"
                      : level(r.stock) === "low"
                        ? "Low"
                        : "In stock"
                  }}
                </BaseBadge>
              </td>
              <td>
                <div class="adm-cell">
                  <input
                    v-model="r.draft"
                    class="adm-input"
                    style="width: 80px; min-width: 0"
                    inputmode="numeric"
                    :aria-label="`Stock for ${r.product}, ${r.variant}`"
                    @keyup.enter="save(r)"
                  />
                  <BaseButton
                    v-if="r.draft !== String(r.stock)"
                    size="sm"
                    :loading="r.saving"
                    @click="save(r)"
                    >Save</BaseButton
                  >
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <p class="adm-count">
        {{ filtered.length }} of {{ rows.length }} variants
      </p>
    </template>
  </div>
</template>
