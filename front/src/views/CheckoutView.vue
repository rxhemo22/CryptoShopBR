<script setup lang="ts">
import { computed, reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import { errorMessage } from '@/api/client'
import { catalog, refresh } from '@/data/catalogStore'
import { cartItems, clearCart, subtotalCents } from '@/data/cartStore'
import { placeOrder, rememberOrder } from '@/data/OrdersApi'
import { formatPrice } from '@/utils/format'

const router = useRouter()
const form = reactive({
  name: '',
  email: '',
  phone: '',
  line1: '',
  city: '',
  postalCode: '',
  country: '',
  note: '',
  accepted: false,
})
const error = ref('')
const sending = ref(false)

// One key per checkout visit: a double click or a retry after a dropped connection can never create two orders.
const idempotencyKey =
  globalThis.crypto?.randomUUID?.() ?? `k${Date.now().toString(36)}${Math.random().toString(36).slice(2, 12)}`

const shipping = computed(() => catalog.settings.shippingCents)
const total = computed(() => subtotalCents.value + shipping.value)
const money = (cents: number) => formatPrice(cents, catalog.settings.currency)

async function submit() {
  if (sending.value || cartItems.value.length === 0) return
  const f = form
  const email = f.email.trim().toLowerCase()
  if (!f.name.trim()) return (error.value = 'Please enter your name.')
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return (error.value = 'Please enter a valid email.')
  if (!f.phone.trim()) return (error.value = 'Please enter your phone number.')
  if (!f.line1.trim()) return (error.value = 'Please enter your street address.')
  if (!f.city.trim()) return (error.value = 'Please enter your city.')
  if (!f.postalCode.trim()) return (error.value = 'Please enter your postal code.')
  if (!f.country.trim()) return (error.value = 'Please enter your country.')
  if (!f.accepted) return (error.value = 'Please accept the terms and the privacy policy to continue.')

  error.value = ''
  sending.value = true
  try {
    const order = await placeOrder(
      {
        items: cartItems.value.map((i) => ({ productId: i.product.id, qty: i.qty })),
        customer: { name: f.name.trim(), email, phone: f.phone.trim() },
        address: {
          line1: f.line1.trim(),
          city: f.city.trim(),
          postalCode: f.postalCode.trim(),
          country: f.country.trim(),
        },
        note: f.note.trim(),
        acceptedTerms: true,
      },
      idempotencyKey,
    )
    rememberOrder(order.orderNumber, email)
    clearCart()
    void refresh() // stock changed
    await router.push(`/order/${order.orderNumber}`)
  } catch (e) {
    error.value = errorMessage(e, 'Could not place the order.')
    void refresh()
  } finally {
    sending.value = false
  }
}
</script>

<template>
  <section>
    <RouterLink to="/cart" class="back">&larr; Back to cart</RouterLink>
    <h1>Checkout</h1>

    <div v-if="cartItems.length === 0" class="empty">
      <h2>Your cart is empty</h2>
      <RouterLink to="/" class="btn btn-gold">Browse products</RouterLink>
    </div>

    <div v-else class="layout-2">
      <form class="panel" novalidate @submit.prevent="submit">
        <h2>Your details</h2>
        <div class="field">
          <label for="c-name">Full name</label>
          <input id="c-name" v-model="form.name" type="text" maxlength="80" autocomplete="name" />
        </div>
        <div class="field-row">
          <div class="field">
            <label for="c-email">Email</label>
            <input
              id="c-email"
              v-model="form.email"
              type="text"
              inputmode="email"
              maxlength="120"
              autocomplete="email"
            />
          </div>
          <div class="field">
            <label for="c-phone">Phone</label>
            <input id="c-phone" v-model="form.phone" type="text" inputmode="tel" maxlength="30" autocomplete="tel" />
          </div>
        </div>
        <div class="field">
          <label for="c-line1">Street address</label>
          <input id="c-line1" v-model="form.line1" type="text" maxlength="120" autocomplete="address-line1" />
        </div>
        <div class="field-row">
          <div class="field">
            <label for="c-city">City</label>
            <input id="c-city" v-model="form.city" type="text" maxlength="60" autocomplete="address-level2" />
          </div>
          <div class="field">
            <label for="c-zip">Postcode</label>
            <input id="c-zip" v-model="form.postalCode" type="text" maxlength="20" autocomplete="postal-code" />
          </div>
        </div>
        <div class="field">
          <label for="c-country">Country</label>
          <input id="c-country" v-model="form.country" type="text" maxlength="60" autocomplete="country-name" />
        </div>
        <div class="field">
          <label for="c-note">Note (optional)</label>
          <textarea id="c-note" v-model="form.note" maxlength="500"></textarea>
        </div>

        <label class="check consent">
          <input v-model="form.accepted" type="checkbox" />
          <span>
            I agree to the <RouterLink to="/terms" target="_blank">terms</RouterLink> and have read the
            <RouterLink to="/privacy" target="_blank">privacy policy</RouterLink>.
          </span>
        </label>

        <p v-if="error" class="error" role="alert">{{ error }}</p>
        <button class="btn btn-gold" type="submit" :disabled="sending">
          {{ sending ? 'Placing order…' : 'Place order' }}
        </button>
        <p class="muted small">
          Your items are held for 24 hours while you pay. You can cancel an unpaid order yourself from its order page.
        </p>
      </form>

      <aside class="panel">
        <h2>Order summary</h2>
        <div class="totals">
          <div v-for="i in cartItems" :key="i.product.id">
            <span>{{ i.qty }} &times; {{ i.product.name }}</span>
            <span>{{ money(i.product.priceCents * i.qty) }}</span>
          </div>
          <div>
            <span>Shipping</span><span>{{ money(shipping) }}</span>
          </div>
          <div class="grand">
            <span>Total</span><span>{{ money(total) }}</span>
          </div>
        </div>
        <p class="muted small">The final amount is calculated again by the server.</p>
      </aside>
    </div>
  </section>
</template>
