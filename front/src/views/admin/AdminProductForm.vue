<script setup lang="ts">
import { computed, ref, watch } from "vue";
import { RouterLink, useRoute, useRouter } from "vue-router";
import { adminGetProduct, adminSaveProduct } from "@/api/admin";
import type { ProductInput } from "@/api/admin";
import { categorySlug, listCategories } from "@/api/products";
import { useUiStore } from "@/stores/ui";
import type { Category } from "@/types/models";
import BaseButton from "@/components/ui/BaseButton.vue";
import BaseInput from "@/components/ui/BaseInput.vue";
import BaseSelect from "@/components/ui/BaseSelect.vue";
import SkeletonBlock from "@/components/ui/SkeletonBlock.vue";

interface VariantRow {
  sku: string;
  size: string;
  color: string;
  colorHex: string;
  price: string; // dollars, blank = use the product price
  stock: string;
}

interface ImageRow {
  url: string;
  alt: string;
}

const route = useRoute();
const router = useRouter();
const ui = useUiStore();

const productId = computed(() =>
  typeof route.params.id === "string" ? route.params.id : "",
);
const isEdit = computed(() => !!productId.value);

const categories = ref<Category[]>([]);
const loading = ref(true);
const notFound = ref(false);
const loadError = ref("");
const saving = ref(false);
const formError = ref("");
const errors = ref<Record<string, string>>({});

const name = ref("");
const slug = ref("");
const slugTouched = ref(false);
const description = ref("");
const category = ref("");
const price = ref("");
const compareAt = ref("");
const tags = ref("");
const isActive = ref(true);
const isFeatured = ref(false);
const images = ref<ImageRow[]>([]);
const variants = ref<VariantRow[]>([]);

const blankVariant = (): VariantRow => ({
  sku: "",
  size: "",
  color: "",
  colorHex: "#1f1f1f",
  price: "",
  stock: "0",
});

const categoryOptions = computed(() =>
  categories.value.map((c) => ({ value: c.slug, label: c.name })),
);

function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

// While creating, keep the slug in sync with the name until the admin edits the slug
watch(name, (value) => {
  if (!isEdit.value && !slugTouched.value) slug.value = slugify(value);
});

function toCents(text: string): number | null {
  const t = text.trim();
  if (t === "") return null;
  const n = Number(t);
  return Number.isFinite(n) && n >= 0 ? Math.round(n * 100) : null;
}

const dollars = (cents: number) => (cents / 100).toFixed(2);

let requestId = 0;

async function load() {
  const current = ++requestId;
  loading.value = true;
  notFound.value = false;
  loadError.value = "";
  try {
    categories.value = await listCategories().catch(() => []);

    if (!isEdit.value) {
      variants.value = [blankVariant()];
      return;
    }

    const p = await adminGetProduct(productId.value);
    if (current !== requestId) return;
    if (!p) {
      notFound.value = true;
      return;
    }
    name.value = p.name;
    slug.value = p.slug;
    slugTouched.value = true;
    description.value = p.description;
    category.value = categorySlug(p);
    price.value = dollars(p.basePrice);
    compareAt.value = p.compareAtPrice ? dollars(p.compareAtPrice) : "";
    tags.value = p.tags.join(", ");
    isActive.value = p.isActive;
    isFeatured.value = p.isFeatured;
    images.value = p.images.map((i) => ({ url: i.url, alt: i.alt ?? "" }));
    variants.value = p.variants.map((v) => ({
      sku: v.sku,
      size: v.size ?? "",
      color: v.color ?? "",
      colorHex: v.colorHex ?? "#1f1f1f",
      price: dollars(v.price),
      stock: String(v.stock),
    }));
  } catch {
    if (current !== requestId) return;
    loadError.value = "We could not load this product. Please try again.";
  } finally {
    if (current === requestId) loading.value = false;
  }
}

watch(
  () => route.fullPath,
  () => {
    if (
      route.name === "admin-product-new" ||
      route.name === "admin-product-edit"
    )
      load();
  },
  { immediate: true },
);

function validate(): boolean {
  const e: Record<string, string> = {};
  if (!name.value.trim()) e.name = "Enter a product name.";
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug.value.trim())) {
    e.slug = "Use lowercase letters, numbers and hyphens only.";
  }
  if (!category.value) e.category = "Choose a category.";

  const base = toCents(price.value);
  if (base === null) e.price = "Enter a valid price, for example 29.00.";

  if (compareAt.value.trim()) {
    const compare = toCents(compareAt.value);
    if (compare === null) e.compareAt = "Enter a valid price.";
    else if (base !== null && compare <= base)
      e.compareAt = "Must be higher than the price.";
  }

  if (variants.value.length === 0) {
    e.variants = "Add at least one variant.";
  } else {
    const seen = new Set<string>();
    variants.value.forEach((v, i) => {
      if (e.variants) return;
      const sku = v.sku.trim();
      if (!sku) e.variants = `Variant ${i + 1}: enter a SKU.`;
      else if (seen.has(sku))
        e.variants = `Variant ${i + 1}: SKU “${sku}” is used twice.`;
      else if (v.price.trim() && toCents(v.price) === null)
        e.variants = `Variant ${i + 1}: invalid price.`;
      else if (!Number.isInteger(Number(v.stock)) || Number(v.stock) < 0) {
        e.variants = `Variant ${i + 1}: stock must be a whole number of 0 or more.`;
      }
      seen.add(sku);
    });
  }

  errors.value = e;
  return Object.keys(e).length === 0;
}

async function submit() {
  formError.value = "";
  if (!validate()) {
    formError.value = "Please fix the highlighted fields.";
    return;
  }

  const base = toCents(price.value) as number;
  const input: ProductInput = {
    name: name.value.trim(),
    slug: slug.value.trim(),
    description: description.value.trim(),
    category: category.value,
    basePrice: base,
    compareAtPrice: compareAt.value.trim()
      ? (toCents(compareAt.value) as number)
      : undefined,
    tags: tags.value
      .split(",")
      .map((t) => t.trim())
      .filter(Boolean),
    images: images.value
      .filter((i) => i.url.trim())
      .map((i) => ({ url: i.url.trim(), alt: i.alt.trim() || undefined })),
    variants: variants.value.map((v) => ({
      sku: v.sku.trim(),
      size: v.size.trim() || undefined,
      color: v.color.trim() || undefined,
      colorHex: v.color.trim() ? v.colorHex : undefined,
      price: toCents(v.price) ?? base,
      stock: Math.floor(Number(v.stock)),
    })),
    isActive: isActive.value,
    isFeatured: isFeatured.value,
  };

  saving.value = true;
  try {
    await adminSaveProduct(input, isEdit.value ? productId.value : undefined);
    ui.toastSuccess(
      isEdit.value ? "Product saved" : "Product created",
      input.name,
    );
    router.push("/admin/products");
  } catch (err) {
    formError.value =
      err instanceof Error ? err.message : "We could not save the product.";
  } finally {
    saving.value = false;
  }
}
</script>

<template>
  <div>
    <nav class="adm-crumbs" aria-label="Breadcrumb">
      <RouterLink to="/admin/products">Products</RouterLink>
      <span aria-hidden="true">/</span>
      <span>{{ isEdit ? "Edit product" : "New product" }}</span>
    </nav>

    <div v-if="loading" class="adm-skel" aria-busy="true">
      <SkeletonBlock height="2rem" width="40%" />
      <SkeletonBlock height="220px" radius="var(--radius-lg)" />
    </div>

    <div v-else-if="loadError" class="adm-state" role="alert">
      <p>{{ loadError }}</p>
      <BaseButton @click="load">Try again</BaseButton>
    </div>

    <div v-else-if="notFound" class="adm-state">
      <h1>Product not found</h1>
      <BaseButton to="/admin/products">Back to products</BaseButton>
    </div>

    <form v-else class="adm-form" novalidate @submit.prevent="submit">
      <header class="adm-head">
        <h1>{{ isEdit ? "Edit product" : "New product" }}</h1>
        <div class="adm-actions">
          <BaseButton to="/admin/products" variant="secondary"
            >Cancel</BaseButton
          >
          <BaseButton type="submit" :loading="saving">{{
            isEdit ? "Save changes" : "Create product"
          }}</BaseButton>
        </div>
      </header>

      <p v-if="formError" class="adm-form-error" role="alert">
        {{ formError }}
      </p>

      <section class="adm-panel">
        <h2>Basics</h2>
        <div class="adm-form">
          <BaseInput
            v-model="name"
            label="Name"
            :error="errors.name"
            required
          />
          <div class="adm-grid-2">
            <BaseInput
              v-model="slug"
              label="URL slug"
              hint="Shown in the product link: /products/your-slug"
              :error="errors.slug"
              required
              @input="slugTouched = true"
            />
            <BaseSelect
              v-model="category"
              label="Category"
              placeholder="Choose a category"
              :options="categoryOptions"
              :error="errors.category"
              required
            />
          </div>
          <div>
            <label class="adm-label" for="p-desc">Description</label>
            <textarea
              id="p-desc"
              v-model="description"
              class="adm-textarea"
              rows="4"
            />
          </div>
          <BaseInput
            v-model="tags"
            label="Tags"
            hint="Separate with commas, for example: tee, cotton, basic"
          />
        </div>
      </section>

      <section class="adm-panel">
        <h2>Pricing</h2>
        <div class="adm-grid-2">
          <BaseInput
            v-model="price"
            label="Price (USD)"
            type="text"
            placeholder="29.00"
            :error="errors.price"
            required
          />
          <BaseInput
            v-model="compareAt"
            label="Compare-at price (optional)"
            type="text"
            placeholder="39.00"
            hint="The old price, shown crossed out when higher than the price."
            :error="errors.compareAt"
          />
        </div>
      </section>

      <section class="adm-panel">
        <h2>Images</h2>
        <p class="adm-notice">
          Paste image URLs for now. File upload comes when the backend and image
          storage are connected.
        </p>
        <div class="adm-form">
          <div v-for="(img, i) in images" :key="i" class="adm-cell">
            <img v-if="img.url" :src="img.url" alt="" class="adm-thumb" />
            <input
              v-model="img.url"
              class="adm-input"
              style="flex: 2"
              placeholder="https://…"
              :aria-label="`Image ${i + 1} URL`"
            />
            <input
              v-model="img.alt"
              class="adm-input"
              style="flex: 1"
              placeholder="Alt text"
              :aria-label="`Image ${i + 1} alt text`"
            />
            <button
              type="button"
              class="adm-link danger"
              @click="images.splice(i, 1)"
            >
              Remove
            </button>
          </div>
          <div>
            <BaseButton
              variant="secondary"
              size="sm"
              @click="images.push({ url: '', alt: '' })"
              >Add image</BaseButton
            >
          </div>
        </div>
      </section>

      <section class="adm-panel">
        <h2>Variants and stock</h2>
        <p v-if="errors.variants" class="adm-form-error" role="alert">
          {{ errors.variants }}
        </p>
        <div class="adm-table-wrap">
          <table class="adm-table">
            <thead>
              <tr>
                <th>SKU</th>
                <th>Size</th>
                <th>Color</th>
                <th>Swatch</th>
                <th>Price (USD)</th>
                <th>Stock</th>
                <th><span class="sr-only">Remove</span></th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="(v, i) in variants" :key="i">
                <td>
                  <input
                    v-model="v.sku"
                    class="adm-input"
                    :aria-label="`Variant ${i + 1} SKU`"
                  />
                </td>
                <td>
                  <input
                    v-model="v.size"
                    class="adm-input"
                    placeholder="M"
                    :aria-label="`Variant ${i + 1} size`"
                  />
                </td>
                <td>
                  <input
                    v-model="v.color"
                    class="adm-input"
                    placeholder="Black"
                    :aria-label="`Variant ${i + 1} color`"
                  />
                </td>
                <td>
                  <input
                    v-model="v.colorHex"
                    type="color"
                    class="adm-input"
                    :aria-label="`Variant ${i + 1} swatch`"
                  />
                </td>
                <td>
                  <input
                    v-model="v.price"
                    class="adm-input"
                    placeholder="same"
                    inputmode="decimal"
                    :aria-label="`Variant ${i + 1} price`"
                  />
                </td>
                <td>
                  <input
                    v-model="v.stock"
                    class="adm-input"
                    inputmode="numeric"
                    :aria-label="`Variant ${i + 1} stock`"
                  />
                </td>
                <td>
                  <button
                    type="button"
                    class="adm-link danger"
                    :disabled="variants.length === 1"
                    @click="variants.splice(i, 1)"
                  >
                    Remove
                  </button>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
        <p class="adm-count">
          Leave the price blank to use the product price. Leave size or color
          blank if not needed.
        </p>
        <div style="margin-top: var(--space-3)">
          <BaseButton
            variant="secondary"
            size="sm"
            @click="variants.push(blankVariant())"
            >Add variant</BaseButton
          >
        </div>
      </section>

      <section class="adm-panel">
        <h2>Visibility</h2>
        <div class="adm-form">
          <label class="adm-check"
            ><input v-model="isActive" type="checkbox" /> Visible in the
            shop</label
          >
          <label class="adm-check"
            ><input v-model="isFeatured" type="checkbox" /> Featured on the home
            page</label
          >
        </div>
      </section>

      <div class="adm-actions">
        <BaseButton to="/admin/products" variant="secondary">Cancel</BaseButton>
        <BaseButton type="submit" :loading="saving">{{
          isEdit ? "Save changes" : "Create product"
        }}</BaseButton>
      </div>
    </form>
  </div>
</template>
