<script setup lang="ts">
import { onBeforeUnmount, onMounted, reactive, ref } from 'vue'
import { errorMessage } from '@/api/client'
import { isAdmin } from '@/data/adminSession'
import { refresh } from '@/data/catalogStore'
import { adminListOrders, adminSetStatus } from '@/data/OrdersApi'
import type { AdminOrder, OrderStatus } from '@/types/models'
import { formatPrice } from '@/utils/format'

const orders = ref<AdminOrder[]>([])
const loading = ref(false)
const busy = ref<string | null>(null)
const tx = reactive<Record<string, string>>({})
const notice = ref<{ text: string; kind: 'ok' | 'err' } | null>(null)
let timer: ReturnType<typeof setTimeout> | undefined

const LABELS: Record<OrderStatus, string> = {
  awaiting_payment: 'Awaiting payment',
  paid: 'Paid',
  shipped: 'Shipped',
  cancelled: 'Cancelled',
}

function flash(text: string, kind: 'ok' | 'err' = 'ok') {
  notice.value = { text, kind }
  clearTimeout(timer)
  timer = setTimeout(() => (notice.value = null), 2600)
}

async function load() {
  loading.value = true
  try {
    orders.value = await adminListOrders()
  } catch (e) {
    flash(errorMessage(e, 'Could not load orders.'), 'err')
  } finally {
    loading.value = false
  }
}

async function change(o: AdminOrder, to: Exclude<OrderStatus, 'awaiting_payment'>) {
  if (
    to === 'cancelled' &&
    !window.confirm(`Cancel ${o.orderNumber}? The stock goes back to the shop. Refund any payment yourself.`)
  )
    return
  busy.value = o.id
  try {
    const saved = await adminSetStatus(o.id, to, tx[o.id] ?? '')
    orders.value = orders.value.map((x) => (x.id === o.id ? saved : x))
    flash('Updated \u2713')
    if (to === 'cancelled') void refresh() // stock changed
  } catch (e) {
    flash(errorMessage(e), 'err')
    await load()
  } finally {
    busy.value = null
  }
}

const summary = (o: AdminOrder) => o.items.map((i) => `${i.qty}\u00d7 ${i.name}`).join(', ')

onMounted(() => {
  if (isAdmin.value) void load()
})
onBeforeUnmount(() => clearTimeout(timer))
</script>

<template>
  <section>
    <div v-if="!isAdmin" class="panel login">
      <h1>Admin</h1>
      <p class="muted">Please log in first.</p>
      <RouterLink class="btn btn-gold" to="/admin/login">Go to login</RouterLink>
    </div>

    <template v-else>
      <div class="panel-head">
        <h1>Orders</h1>
        <div class="row-actions">
          <button class="btn btn-gold" type="button" :disabled="loading" @click="load">
            {{ loading ? 'Loading…' : 'Refresh' }}
          </button>
          <RouterLink class="btn btn-ghost" to="/admin">Products</RouterLink>
        </div>
      </div>

      <div class="panel">
        <div v-if="!loading && orders.length === 0" class="empty">
          <h2>No orders yet</h2>
          <p class="muted">New orders will appear here.</p>
        </div>
        <div v-else class="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Order</th>
                <th>Customer</th>
                <th>Items</th>
                <th>Total</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="o in orders" :key="o.id">
                <td>
                  <strong>{{ o.orderNumber }}</strong><br />
                  <span class="muted small">{{ new Date(o.createdAt).toLocaleString() }}</span>
                </td>
                <td class="small">
                  {{ o.customer.name }}<br />{{ o.customer.email }}<br />{{ o.customer.phone }}<br />
                  {{ o.address.line1 }}, {{ o.address.postalCode }} {{ o.address.city }}, {{ o.address.country }}
                  <template v-if="o.note"
                    ><br /><em>Note: {{ o.note }}</em></template
                  >
                </td>
                <td class="small">{{ summary(o) }}</td>
                <td>{{ formatPrice(o.totalCents, o.currency) }}</td>
                <td>
                  <span class="status" :class="o.status">{{ LABELS[o.status] }}</span>
                  <p v-if="o.txReference" class="muted small">Tx: {{ o.txReference }}</p>
                  <p v-if="o.cancelReason" class="muted small">{{ o.cancelReason }}</p>
                </td>
                <td>
                  <div class="row-actions">
                    <template v-if="o.status === 'awaiting_payment'">
                      <input
                        v-model="tx[o.id]"
                        class="tx-input"
                        type="text"
                        maxlength="200"
                        placeholder="Transaction ID (optional)"
                        :aria-label="`Transaction ID for ${o.orderNumber}`"
                      />
                      <button class="btn btn-sm" type="button" :disabled="busy === o.id" @click="change(o, 'paid')">
                        Mark paid
                      </button>
                      <button
                        class="btn btn-ghost btn-sm"
                        type="button"
                        :disabled="busy === o.id"
                        @click="change(o, 'cancelled')"
                      >
                        Cancel
                      </button>
                    </template>
                    <template v-else-if="o.status === 'paid'">
                      <button class="btn btn-sm" type="button" :disabled="busy === o.id" @click="change(o, 'shipped')">
                        Mark shipped
                      </button>
                      <button
                        class="btn btn-ghost btn-sm"
                        type="button"
                        :disabled="busy === o.id"
                        @click="change(o, 'cancelled')"
                      >
                        Cancel
                      </button>
                    </template>
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </template>

    <div v-if="notice" class="notice" :class="{ err: notice.kind === 'err' }" role="status">{{ notice.text }}</div>
  </section>
</template>
