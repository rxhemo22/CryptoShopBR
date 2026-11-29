<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRoute } from 'vue-router'
import { errorMessage } from '@/api/client'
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
  <section>
    <h1>Your order</h1>

    <form v-if="!order" class="panel login" @submit.prevent="find">
      <p class="muted">Enter your order number and the email you used at checkout.</p>
      <div class="field">
        <label for="o-num">Order number</label>
        <input id="o-num" v-model="number" type="text" maxlength="20" autocomplete="off" placeholder="ORD-XXXXXXXX" />
      </div>
      <div class="field">
        <label for="o-email">Email</label>
        <input id="o-email" v-model="email" type="text" inputmode="email" maxlength="120" autocomplete="email" />
      </div>
      <p v-if="error" class="error" role="alert">{{ error }}</p>
      <button class="btn" type="submit" :disabled="loading">{{ loading ? 'Looking…' : 'Find my order' }}</button>
    </form>

    <template v-else>
      <div class="panel-head">
        <h2>{{ order.orderNumber }}</h2>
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
        <a v-if="contact" class="btn btn-gold" :href="contact">Contact us</a>
        <button class="btn btn-ghost" type="button" :disabled="loading" @click="cancel">Cancel this order</button>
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
        <RouterLink to="/" class="btn-gold">Back to shop</RouterLink>
      </div>
    </template>
  </section>
</template>
