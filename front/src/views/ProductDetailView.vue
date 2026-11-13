<script setup lang="ts">
import { computed, ref, watch } from "vue";
import { RouterLink, useRoute } from "vue-router";
import {
  categoryName,
  categorySlug,
  getProduct,
  listCategories,
  listProducts,
} from "@/api/products";
import { useSeo } from "@/composables/useSeo";
import { useCartStore } from "@/stores/cart";
import { useUiStore } from "@/stores/ui";
import type { Category, Product } from "@/types/models";
import { discountPercent, formatPrice } from "@/utils/format";
import BaseBadge from "@/components/ui/BaseBadge.vue";
import BaseButton from "@/components/ui/BaseButton.vue";
import SkeletonBlock from "@/components/ui/SkeletonBlock.vue";
import ProductGallery from "@/components/product/ProductGallery.vue";
import ColorSelector from "@/components/product/ColorSelector.vue";
import SizeSelector from "@/components/product/SizeSelector.vue";
import SizeGuideModal from "@/components/product/SizeGuideModal.vue";
import ProductGrid from "@/components/product/ProductGrid.vue";

const route = useRoute();
const cart = useCartStore();
const ui = useUiStore();

const product = ref<Product | null>(null);
const categories = ref<Category[]>([]);
const related = ref<Product[]>([]);
const loading = ref(true);
const notFound = ref(false);
const error = ref("");

const selectedColor = ref("");
const selectedSize = ref("");
const quantity = ref(1);
const sizeGuideOpen = ref(false);
const triedToAdd = ref(false);

// ─── Loading ──────────────────────────────────────────────────────────────────
let requestId = 0;

async function load(slug: string) {
  const id = ++requestId;
  loading.value = true;
  notFound.value = false;
  error.value = "";
  related.value = [];
  selectedColor.value = "";
  selectedSize.value = "";
  quantity.value = 1;
  triedToAdd.value = false;

  try {
    const [p, cats] = await Promise.all([
      getProduct(slug),
      listCategories().catch(() => []),
    ]);
    if (id !== requestId) return;
    categories.value = cats;

    if (!p) {
      product.value = null;
      notFound.value = true;
      return;
    }
    product.value = p;

    // Pre-select: first color that is in stock, and the only size if there is just one
    const firstColor = colors.value.find((c) => c.available) ?? colors.value[0];
    if (firstColor) selectedColor.value = firstColor.name;
    if (sizes.value.length === 1 && sizes.value[0].available)
      selectedSize.value = sizes.value[0].value;

    loadRelated(p, id);
  } catch {
    if (id !== requestId) return;
    error.value = "We could not load this product. Please try again.";
  } finally {
    if (id === requestId) loading.value = false;
  }
}

async function loadRelated(p: Product, id: number) {
  try {
    const res = await listProducts({ category: categorySlug(p), limit: 5 });
    if (id !== requestId) return;
    related.value = res.data.filter((x) => x.id !== p.id).slice(0, 4);
  } catch {
    // Related products are optional
  }
}

watch(
  () => route.params.slug,
  (slug) => {
    if (route.name !== "product-detail" || typeof slug !== "string") return;
    load(slug);
  },
  { immediate: true },
);

// ─── Options ──────────────────────────────────────────────────────────────────
const variants = computed(() => product.value?.variants ?? []);

const colors = computed(() => {
  const map = new Map<
    string,
    { name: string; hex: string; available: boolean }
  >();
  for (const v of variants.value) {
    if (!v.color) continue;
    const existing = map.get(v.color);
    if (!existing) {
      map.set(v.color, {
        name: v.color,
        hex: v.colorHex ?? "#cccccc",
        available: v.stock > 0,
      });
    } else if (v.stock > 0) {
      existing.available = true;
    }
  }
  return [...map.values()];
});

const sizes = computed(() => {
  const order: string[] = [];
  for (const v of variants.value) {
    if (v.size && !order.includes(v.size)) order.push(v.size);
  }
  return order.map((size) => ({
    value: size,
    available: variants.value.some(
      (v) =>
        v.size === size &&
        v.stock > 0 &&
        (!selectedColor.value || !v.color || v.color === selectedColor.value),
    ),
  }));
});

const hasColors = computed(() => colors.value.length > 0);
const hasSizes = computed(() => sizes.value.length > 0);
const isOneSize = computed(
  () => sizes.value.length === 1 && sizes.value[0].value === "One size",
);

const variant = computed(() => {
  if (hasColors.value && !selectedColor.value) return undefined;
  if (hasSizes.value && !selectedSize.value) return undefined;
  return variants.value.find(
    (v) =>
      (!hasColors.value || v.color === selectedColor.value) &&
      (!hasSizes.value || v.size === selectedSize.value),
  );
});

// If the chosen color doesn't come in the chosen size, clear the size
watch(selectedColor, () => {
  const current = sizes.value.find((s) => s.value === selectedSize.value);
  if (current && !current.available) selectedSize.value = "";
});

const maxQuantity = computed(() => Math.min(10, variant.value?.stock ?? 10));

watch(maxQuantity, (max) => {
  if (quantity.value > max) quantity.value = Math.max(1, max);
});

// ─── Display ──────────────────────────────────────────────────────────────────
const price = computed(
  () => variant.value?.price ?? product.value?.basePrice ?? 0,
);
const percent = computed(() =>
  product.value?.compareAtPrice
    ? discountPercent(product.value.compareAtPrice, price.value)
    : 0,
);
const soldOut = computed(
  () => variants.value.length > 0 && variants.value.every((v) => v.stock <= 0),
);
const lowStock = computed(
  () => !!variant.value && variant.value.stock > 0 && variant.value.stock <= 3,
);
const crumbCategory = computed(() =>
  product.value
    ? {
        slug: categorySlug(product.value),
        name: categoryName(product.value, categories.value),
      }
    : null,
);

const selectionError = computed(() => {
  if (!triedToAdd.value || variant.value) return "";
  if (hasColors.value && !selectedColor.value) return "Please choose a color.";
  if (hasSizes.value && !selectedSize.value) return "Please choose a size.";
  return "This combination is not available.";
});

useSeo(() => ({
  title:
    product.value?.name ?? (notFound.value ? "Product not found" : "Product"),
  description: product.value?.description,
}));

// ─── Cart ─────────────────────────────────────────────────────────────────────
function addToCart() {
  if (!product.value) return;
  triedToAdd.value = true;
  const v = variant.value;
  if (!v || v.stock <= 0) return;

  cart.addItemLocally({
    id: `${product.value.id}:${v.sku}`,
    productId: product.value.id,
    variantSku: v.sku,
    name: product.value.name,
    image: product.value.images[0]?.url,
    size: v.size,
    color: v.color,
    price: v.price,
    quantity: quantity.value,
  });

  const detail = [v.color, v.size && v.size !== "One size" ? v.size : ""]
    .filter(Boolean)
    .join(" · ");
  ui.toastSuccess(
    "Added to cart",
    `${product.value.name}${detail ? ` (${detail})` : ""}`,
  );
}
</script>

<template>
  <div class="view container">
    <!-- Loading -->
    <div v-if="loading" class="layout" aria-busy="true">
      <div class="skel-media">
        <SkeletonBlock height="100%" radius="var(--radius-md)" />
      </div>
      <div class="skel-info">
        <SkeletonBlock width="40%" />
        <SkeletonBlock height="2rem" width="80%" />
        <SkeletonBlock width="25%" height="1.5rem" />
        <SkeletonBlock height="5rem" />
        <SkeletonBlock height="3rem" />
      </div>
    </div>

    <!-- Error -->
    <div v-else-if="error" class="state" role="alert">
      <h1>Something went wrong</h1>
      <p>{{ error }}</p>
      <BaseButton @click="load(String(route.params.slug))"
        >Try again</BaseButton
      >
    </div>

    <!-- Not found -->
    <div v-else-if="notFound || !product" class="state">
      <h1>Product not found</h1>
      <p>This product may have been removed or the link is incorrect.</p>
      <BaseButton to="/products">Browse the shop</BaseButton>
    </div>

    <!-- Product -->
    <template v-else>
      <nav class="crumbs" aria-label="Breadcrumb">
        <RouterLink to="/products">Shop</RouterLink>
        <template v-if="crumbCategory">
          <span aria-hidden="true">/</span>
          <RouterLink :to="`/products?category=${crumbCategory.slug}`">{{
            crumbCategory.name
          }}</RouterLink>
        </template>
        <span aria-hidden="true">/</span>
        <span class="current">{{ product.name }}</span>
      </nav>

      <div class="layout">
        <ProductGallery :images="product.images" :name="product.name" />

        <div class="info">
          <h1 class="title">{{ product.name }}</h1>

          <p class="price">
            <span class="now">{{ formatPrice(price) }}</span>
            <s v-if="product.compareAtPrice && percent > 0" class="compare">
              {{ formatPrice(product.compareAtPrice) }}
            </s>
            <BaseBadge v-if="percent > 0" tone="accent"
              >-{{ percent }}%</BaseBadge
            >
          </p>

          <p class="desc">{{ product.description }}</p>

          <div v-if="soldOut" class="sold-out">
            <BaseBadge>Sold out</BaseBadge>
            <p>This item is currently unavailable.</p>
          </div>

          <template v-else>
            <div v-if="hasColors" class="option">
              <p class="option-label">
                Color: <strong>{{ selectedColor || "Select" }}</strong>
              </p>
              <ColorSelector v-model="selectedColor" :colors="colors" />
            </div>

            <div v-if="hasSizes && !isOneSize" class="option">
              <div class="option-head">
                <p class="option-label">
                  Size: <strong>{{ selectedSize || "Select" }}</strong>
                </p>
                <button
                  type="button"
                  class="link-btn"
                  @click="sizeGuideOpen = true"
                >
                  Size guide
                </button>
              </div>
              <SizeSelector v-model="selectedSize" :sizes="sizes" />
            </div>

            <p v-if="selectionError" class="field-error" role="alert">
              {{ selectionError }}
            </p>
            <p v-if="lowStock" class="low-stock">
              Only {{ variant?.stock }} left in this size.
            </p>

            <div class="buy">
              <div class="qty" role="group" aria-label="Quantity">
                <button
                  type="button"
                  aria-label="Decrease quantity"
                  :disabled="quantity <= 1"
                  @click="quantity--"
                >
                  −
                </button>
                <span aria-live="polite">{{ quantity }}</span>
                <button
                  type="button"
                  aria-label="Increase quantity"
                  :disabled="quantity >= maxQuantity"
                  @click="quantity++"
                >
                  +
                </button>
              </div>
              <BaseButton size="lg" class="add" @click="addToCart"
                >Add to cart</BaseButton
              >
            </div>
          </template>

          <div class="details">
            <details>
              <summary>Shipping</summary>
              <p>
                Delivery options and prices are shown at checkout. Replace this
                text with your shipping policy.
              </p>
            </details>
            <details>
              <summary>Returns</summary>
              <p>
                Not happy with your order? You can start a return from your
                account. Replace this text with your returns policy.
              </p>
            </details>
          </div>
        </div>
      </div>

      <section v-if="related.length" class="related">
        <h2>You may also like</h2>
        <ProductGrid :products="related" />
      </section>

      <SizeGuideModal v-model="sizeGuideOpen" />
    </template>
  </div>
</template>

<style scoped>
.crumbs {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-2);
  margin-bottom: var(--space-5);
  font-size: var(--text-sm);
  color: var(--color-text-muted);
}
.crumbs a:hover {
  color: var(--color-text);
  text-decoration: underline;
}
.current {
  color: var(--color-text);
}

.layout {
  display: grid;
  gap: var(--space-6);
}
.skel-media {
  aspect-ratio: 4 / 5;
}
.skel-info {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
}

.title {
  font-size: var(--text-3xl);
}
.price {
  display: flex;
  align-items: center;
  gap: var(--space-3);
  margin-top: var(--space-3);
}
.now {
  font-size: var(--text-xl);
  font-weight: 600;
}
.compare {
  color: var(--color-text-muted);
}
.desc {
  margin-top: var(--space-4);
  color: var(--color-text-muted);
}

.option {
  margin-top: var(--space-5);
}
.option-head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
}
.option-label {
  font-size: var(--text-sm);
  margin-bottom: var(--space-2);
}
.link-btn {
  background: none;
  border: none;
  font-size: var(--text-sm);
  text-decoration: underline;
  text-underline-offset: 3px;
  color: var(--color-text-muted);
}
.link-btn:hover {
  color: var(--color-text);
}

.field-error {
  margin-top: var(--space-3);
  color: var(--color-danger);
  font-size: var(--text-sm);
}
.low-stock {
  margin-top: var(--space-3);
  color: var(--color-warning);
  font-size: var(--text-sm);
  font-weight: 500;
}

.buy {
  display: flex;
  gap: var(--space-3);
  margin-top: var(--space-5);
}
.add {
  flex: 1;
}
.qty {
  display: inline-flex;
  align-items: center;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
}
.qty button {
  width: 42px;
  height: 100%;
  background: none;
  border: none;
  font-size: 1.25rem;
}
.qty button:disabled {
  opacity: 0.35;
  cursor: not-allowed;
}
.qty span {
  min-width: 28px;
  text-align: center;
  font-weight: 500;
}

.sold-out {
  margin-top: var(--space-5);
  display: flex;
  align-items: center;
  gap: var(--space-3);
  color: var(--color-text-muted);
}

.details {
  margin-top: var(--space-7);
  border-top: 1px solid var(--color-border);
}
.details details {
  border-bottom: 1px solid var(--color-border);
  padding: var(--space-4) 0;
}
.details summary {
  font-weight: 500;
  cursor: pointer;
}
.details p {
  margin-top: var(--space-3);
  font-size: var(--text-sm);
  color: var(--color-text-muted);
}

.related {
  margin-top: var(--space-9);
}
.related h2 {
  margin-bottom: var(--space-5);
}

.state {
  text-align: center;
  padding-block: var(--space-8);
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--space-3);
}
.state p {
  color: var(--color-text-muted);
}

@media (min-width: 900px) {
  .layout {
    grid-template-columns: 1.1fr 1fr;
    gap: var(--space-8);
    align-items: start;
  }
  .info {
    position: sticky;
    top: calc(var(--header-height) + var(--space-5));
  }
}
</style>
