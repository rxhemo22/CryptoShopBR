<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRoute } from 'vue-router'
import { errorMessage } from '@/api/client'
import AuthLayout from '@/components/layout/AuthLayout.vue'
import { catalog } from '@/data/catalogStore'
import { cancelOrder, lookupOrder, recallOrder } from '@/data/OrdersApi'
import type { Order, OrderStatus } from '@/types/models'
import { contactHref, formatPrice } from '@/utils/format'

const route = useRoute()
const number = ref(typeof route.params.number === 'string' ? route.params.number : '')
const email = ref('')
const order = ref<Order | null>(null)
const error = ref('')
const loading = ref(false)

const LABELS: Record<OrderStatus, string> = {
  awaiting_payment: 'Waiting for your payment',
  paid: 'Payment confirmed, we are preparing your order',
  shipped: 'Shipped',
  cancelled: 'Cancelled',
}

const money = (cents: number) => formatPrice(cents, order.value?.currency ?? catalog.settings.currency)
const contact = computed(() =>
  order.value ? contactHref(catalog.settings.contact, `order ${order.value.orderNumber}`) : '',
)

async function find() {
  if (loading.value) return
  error.value = ''
  loading.value = true
  try {
    order.value = await lookupOrder(number.value, email.value)
  } catch (e) {
    order.value = null
    error.value = errorMessage(e, 'Could not look up the order.')
  } finally {
    loading.value = false
  }
}

onMounted(() => {
  const last = recallOrder()
  if (last && number.value && last.orderNumber === number.value.toUpperCase()) {
    email.value = last.email
    void find()
  }
})
async function cancel() {
  if (!order.value || loading.value) return
  if (!window.confirm('Cancel this order? Your items go back on sale and this cannot be undone.')) return
  loading.value = true
  error.value = ''
  try {
    order.value = await cancelOrder(order.value.orderNumber, order.value.customer.email)
  } catch (e) {
    error.value = errorMessage(e, 'Could not cancel the order.')
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <AuthLayout v-if="!order" image="/track.webp">
    <form class="panel login" @submit.prevent="find">
      <div class="auth-head">
        <div class="auth-badge" aria-hidden="true">
          <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">
            <path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z" />
            <path d="m3.3 7 8.7 5 8.7-5" />
            <path d="M12 22V12" />
          </svg>
        </div>
        <h1>Track Your Order</h1>
        <p>Enter your order number and the email you used at checkout</p>
      </div>

      <div class="field">
        <label for="o-num">Order number</label>
        <div class="input-wrap">
          <span class="input-icon" aria-hidden="true">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
              <line x1="4" y1="9" x2="20" y2="9" />
              <line x1="4" y1="15" x2="20" y2="15" />
              <line x1="10" y1="3" x2="8" y2="21" />
              <line x1="16" y1="3" x2="14" y2="21" />
            </svg>
          </span>
          <input id="o-num" v-model="number" type="text" maxlength="20" autocomplete="off" placeholder="ORD-XXXXXXXX" />
        </div>
      </div>

      <div class="field">
        <label for="o-email">Email</label>
        <div class="input-wrap">
          <span class="input-icon" aria-hidden="true">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
              <rect x="2" y="4" width="20" height="16" rx="2" />
              <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
            </svg>
          </span>
          <input id="o-email" v-model="email" type="text" inputmode="email" maxlength="120" autocomplete="email" placeholder="you@example.com" />
        </div>
      </div>

      <p v-if="error" class="error" role="alert">{{ error }}</p>

      <button class="btn btn-gold btn-block" type="submit" :disabled="loading">
        <span>{{ loading ? 'Looking…' : 'Find my order' }}</span>
        <svg v-if="!loading" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <path d="M5 12h14" />
          <path d="m12 5 7 7-7 7" />
        </svg>
      </button>

      <div class="auth-links">
        <RouterLink class="muted small" to="/">Back to the shop</RouterLink>
      </div>
    </form>
  </AuthLayout>

  <section v-else class="container page">
    <div class="panel-head">
      <div>
        <h1>Your order</h1>
        <h2 class="mono" style="margin: 0">{{ order.orderNumber }}</h2>
      </div>
      <span class="status" :class="order.status">{{ LABELS[order.status] }}</span>
    </div>

    <div v-if="order.status === 'awaiting_payment'" class="pay-box">
      <h3>How to pay</h3>
      <p>
        Send exactly <strong>{{ money(order.totalCents) }}</strong> worth of crypto to:
      </p>
      <p class="desc">{{ catalog.settings.paymentInstructions || 'Contact us to get the payment details.' }}</p>
      <p class="muted">
        Pay before {{ new Date(order.expiresAt).toLocaleString() }}, or the order is cancelled automatically. After
        paying, contact us with your order number and the transaction ID.
      </p>
      <div class="row-actions">
        <a v-if="contact" class="btn btn-gold" :href="contact">Contact us</a>
        <button class="btn btn-ghost" type="button" :disabled="loading" @click="cancel">Cancel this order</button>
      </div>
    </div>
    <p v-if="error" class="error" role="alert">{{ error }}</p>

    <div class="panel">
      <h3>Items</h3>
      <div class="totals">
        <div v-for="i in order.items" :key="i.productId">
          <span>{{ i.qty }} &times; {{ i.name }}</span>
          <span>{{ money(i.priceCents * i.qty) }}</span>
        </div>
        <div>
          <span>Shipping</span><span>{{ money(order.shippingCents) }}</span>
        </div>
        <div class="grand">
          <span>Total</span><span>{{ money(order.totalCents) }}</span>
        </div>
      </div>
    </div>

    <div class="panel">
      <h3>Delivery</h3>
      <p>
        {{ order.customer.name }}<br />
        {{ order.address.line1 }}<br />
        {{ order.address.postalCode }} {{ order.address.city }}, {{ order.address.country }}<br />
        {{ order.customer.phone }}
      </p>
    </div>

    <div class="row-actions">
      <button class="btn btn-ghost" type="button" :disabled="loading" @click="find">Refresh status</button>
      <button class="btn btn-ghost" type="button" @click="order = null">Check another order</button>
      <RouterLink to="/" class="btn btn-gold">Back to shop</RouterLink>
    </div>
  </section>
</template>
