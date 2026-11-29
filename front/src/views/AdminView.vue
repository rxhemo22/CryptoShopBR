<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue'
import { errorMessage } from '@/api/client'
import {
  catalog,
  deleteWithUndo,
  refresh,
  saveProduct,
  saveSettings,
  setVisible,
  uploadImage,
} from '@/data/catalogStore'
import { isAdmin, login, logout } from '@/data/adminSession'
import { pushToast } from '@/data/toast'
import { centsToInput, formatPrice, parsePriceToCents, safeImageSrc } from '@/utils/format'

// Load the right list (all products for the admin, visible ones otherwise)
watch(
  isAdmin,
  () => {
    void refresh()
  },
  { immediate: true },
)

// ---- login ----
const password = ref('')
const loginError = ref('')
const shake = ref(false)
const loggingIn = ref(false)

async function doLogin() {
  loggingIn.value = true
  try {
    await login(password.value)
    password.value = ''
    loginError.value = ''
  } catch (e) {
    loginError.value = errorMessage(e, 'Login failed.')
    shake.value = true
  } finally {
    loggingIn.value = false
  }
}

// ---- product form ----
const formOpen = ref(false)
const editingId = ref<string | null>(null)
const formError = ref('')
const saving = ref(false)
const uploading = ref(false)
const form = reactive({
  name: '',
  price: '',
  stock: '1',
  description: '',
  category: '',
  image: '',
  visible: true,
})

const existingCategories = computed(() => [...new Set(catalog.products.map((p) => p.category).filter(Boolean))].sort())

function openNew() {
  editingId.value = null
  Object.assign(form, { name: '', price: '', stock: '1', description: '', category: '', image: '', visible: true })
  formError.value = ''
  formOpen.value = true
}

function openEdit(id: string) {
  const p = catalog.products.find((x) => x.id === id)
  if (!p) return
  editingId.value = id
  Object.assign(form, {
    name: p.name,
    price: centsToInput(p.priceCents),
    stock: String(p.stock),
    description: p.description,
    category: p.category ?? '',
    image: p.image,
    visible: p.visible,
  })
  formError.value = ''
  formOpen.value = true
}

async function onFile(e: Event) {
  const input = e.target as HTMLInputElement
  const file = input.files?.[0]
  if (!file) return
  uploading.value = true
  try {
    form.image = await uploadImage(file)
    formError.value = ''
  } catch (err) {
    formError.value = errorMessage(err, 'Could not upload that image.')
  } finally {
    uploading.value = false
    input.value = ''
  }
}

async function submit() {
  const name = form.name.trim()
  const priceCents = parsePriceToCents(form.price)
  const stock = Number(form.stock)
  if (!name) return (formError.value = 'Please enter a name.')
  if (priceCents === null) return (formError.value = 'Please enter a valid price, like 12.50.')
  if (!Number.isInteger(stock) || stock < 0) return (formError.value = 'Stock must be a whole number, 0 or more.')

  saving.value = true
  const res = await saveProduct(
    {
      name,
      priceCents,
      stock,
      description: form.description.trim(),
      category: form.category.trim(),
      image: form.image,
      visible: form.visible,
    },
    editingId.value ?? undefined,
  )
  saving.value = false
  if (!res.ok) return (formError.value = res.error)
  formOpen.value = false
  pushToast('Saved')
}

// Deleting shows an Undo toast; the server delete only happens after it expires.
function onDelete(id: string) {
  if (editingId.value === id) formOpen.value = false
  deleteWithUndo(id)
}

// The switch flips at once; the store rolls it back if the server refuses.
async function toggleVisible(id: string, e: Event) {
  const wanted = (e.target as HTMLInputElement).checked
  const res = await setVisible(id, wanted)
  if (!res.ok) pushToast(res.error, 'err')
}

// ---- settings ----
const s = reactive({ ...catalog.settings })
const shipping = ref(centsToInput(catalog.settings.shippingCents))
watch(
  () => catalog.settings,
  (v) => {
    Object.assign(s, v)
    shipping.value = centsToInput(v.shippingCents)
  },
  { immediate: true },
)

async function submitSettings() {
  const currency = s.currency.trim().toUpperCase()
  if (!/^[A-Z]{3}$/.test(currency)) return pushToast('Currency must be a 3-letter code, like GBP or EUR.', 'err')
  const shippingCents = parsePriceToCents(shipping.value.trim() || '0')
  if (shippingCents === null) return pushToast('Shipping must be a number, like 5.00.', 'err')
  const res = await saveSettings({
    storeName: s.storeName.trim() || 'TCA Store',
    tagline: s.tagline.trim(),
    currency,
    contact: s.contact.trim(),
    shippingCents,
    paymentInstructions: s.paymentInstructions.trim(),
    home: catalog.settings.home, // the homepage text is edited on the "Page content" screen
  })
  pushToast(res.ok ? 'Settings saved' : res.error, res.ok ? 'ok' : 'err')
}
</script>

<template>
  <section>
    <!-- Login -->
    <form
      v-if="!isAdmin"
      class="panel login"
      :class="{ shake }"
      @submit.prevent="doLogin"
      @animationend="shake = false"
    >
      <h1>Admin</h1>
      <div class="field">
        <label for="pw">Password</label>
        <input id="pw" v-model="password" type="password" autocomplete="current-password" />
      </div>
      <p v-if="loginError" class="error" role="alert">{{ loginError }}</p>
      <button class="btn btn-gold" type="submit" :disabled="loggingIn">{{ loggingIn ? 'Checking…' : 'Log in' }}</button>
    </form>

    <template v-else>
      <div class="panel-head">
        <h1>Your products ({{ catalog.products.length }})</h1>
        <div class="row-actions">
          <button class="btn btn-gold" type="button" @click="openNew">+ Add product</button>
          <RouterLink class="btn btn-ghost" to="/admin/orders">Orders</RouterLink>
          <RouterLink class="btn btn-ghost" to="/admin/content">Page content</RouterLink>
          <RouterLink class="btn btn-ghost" to="/">View site</RouterLink>
          <button class="btn btn-ghost" type="button" @click="logout">Log out</button>
        </div>
      </div>

      <!-- Product form -->
      <form v-if="formOpen" class="panel" @submit.prevent="submit">
        <h2>{{ editingId ? 'Edit product' : 'New product' }}</h2>
        <div class="field">
          <label for="p-name">Name</label>
          <input id="p-name" v-model="form.name" type="text" maxlength="80" />
        </div>
        <div class="field-row">
          <div class="field">
            <label for="p-price">Price ({{ catalog.settings.currency }})</label>
            <input id="p-price" v-model="form.price" type="text" inputmode="decimal" placeholder="12.50" />
          </div>
          <div class="field">
            <label for="p-stock">Stock</label>
            <input id="p-stock" v-model="form.stock" type="text" inputmode="numeric" />
          </div>
        </div>
        <div class="field">
          <label for="p-cat">Category</label>
          <input
            id="p-cat"
            v-model="form.category"
            type="text"
            maxlength="40"
            list="cat-list"
            placeholder="e.g. Rackets"
          />
          <datalist id="cat-list"><option v-for="c in existingCategories" :key="c" :value="c" /></datalist>
        </div>
        <div class="field">
          <label for="p-desc">Description</label>
          <textarea id="p-desc" v-model="form.description" maxlength="2000"></textarea>
        </div>
        <div class="field">
          <label for="p-img">Photo</label>
          <input id="p-img" type="file" accept="image/*" :disabled="uploading" @change="onFile" />
          <p v-if="uploading" class="muted" aria-live="polite">Uploading&hellip;</p>
          <img v-if="safeImageSrc(form.image)" :src="safeImageSrc(form.image)" class="preview" alt="Preview" />
        </div>
        <label class="check"><input v-model="form.visible" type="checkbox" /> Show on the website</label>
        <p v-if="formError" class="error" role="alert">{{ formError }}</p>
        <div class="row-actions">
          <button class="btn btn-gold" type="submit" :disabled="saving || uploading">
            {{ saving ? 'Saving…' : 'Save' }}
          </button>
          <button class="btn btn-ghost" type="button" @click="formOpen = false">Cancel</button>
        </div>
      </form>

      <!-- Product list -->
      <div class="panel">
        <p v-if="catalog.status === 'loading' && catalog.products.length === 0" class="muted">Loading&hellip;</p>
        <div v-else-if="catalog.status === 'error' && catalog.products.length === 0" role="alert">
          <p class="error">{{ catalog.error }}</p>
          <button class="btn btn-gold" type="button" @click="refresh()">Try again</button>
        </div>
        <div v-else-if="catalog.products.length === 0" class="empty">
          <h2>No products yet</h2>
          <p class="muted">Add your first product to show it on the home page.</p>
        </div>
        <div v-else class="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Photo</th>
                <th>Name</th>
                <th>Category</th>
                <th>Price</th>
                <th>Stock</th>
                <th>Visible</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="p in catalog.products" :key="p.id">
                <td><img class="thumb" :src="safeImageSrc(p.image) || undefined" alt="" /></td>
                <td>{{ p.name }}</td>
                <td>{{ p.category || '—' }}</td>
                <td>{{ formatPrice(p.priceCents, catalog.settings.currency) }}</td>
                <td>{{ p.stock }}</td>
                <td>
                  <label class="check">
                    <input
                      type="checkbox"
                      :checked="p.visible"
                      :aria-label="`Show ${p.name}`"
                      @change="toggleVisible(p.id, $event)"
                    />
                  </label>
                </td>
                <td>
                  <div class="row-actions">
                    <button class="btn btn-ghost btn-sm" type="button" @click="openEdit(p.id)">Edit</button>
                    <button class="btn btn-ghost btn-sm" type="button" @click="onDelete(p.id)">Delete</button>
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <!-- Settings -->
      <form class="panel" @submit.prevent="submitSettings">
        <h2>Store settings</h2>
        <div class="field">
          <label for="s-name">Store name</label>
          <input id="s-name" v-model="s.storeName" type="text" maxlength="40" />
        </div>
        <div class="field">
          <label for="s-tag">Line under the home headline</label>
          <input id="s-tag" v-model="s.tagline" type="text" maxlength="100" />
        </div>
        <div class="field-row">
          <div class="field">
            <label for="s-cur">Currency code</label>
            <input id="s-cur" v-model="s.currency" type="text" maxlength="3" placeholder="GBP" />
          </div>
          <div class="field">
            <label for="s-contact">Contact (email, phone or link)</label>
            <input id="s-contact" v-model="s.contact" type="text" maxlength="120" />
          </div>
        </div>
        <div class="field">
          <label for="s-ship">Shipping fee ({{ s.currency }})</label>
          <input id="s-ship" v-model="shipping" type="text" inputmode="decimal" placeholder="5.00" />
        </div>
        <div class="field">
          <label for="s-pay">How to pay (shown on the order page)</label>
          <textarea id="s-pay" v-model="s.paymentInstructions" maxlength="1000"></textarea>
        </div>
        <button class="btn btn-gold" type="submit">Save settings</button>
      </form>
    </template>
  </section>
</template>
