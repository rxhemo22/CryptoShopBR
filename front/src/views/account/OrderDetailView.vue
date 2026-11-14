<script setup lang="ts">
import { computed, ref, watch } from "vue";
import { RouterLink, useRoute } from "vue-router";
import { getMyOrder, listReturnsForOrder } from "@/api/orders";
import type { Order, Return, ReturnStatus } from "@/types/models";
import {
  formatDate,
  formatDateTime,
  formatOrderStatus,
  formatPrice,
  getOrderStatusTone,
} from "@/utils/format";
import BaseBadge from "@/components/ui/BaseBadge.vue";
import BaseButton from "@/components/ui/BaseButton.vue";
import SkeletonBlock from "@/components/ui/SkeletonBlock.vue";

type Tone = "neutral" | "info" | "success" | "warning" | "danger";

const RETURN_LABELS: Record<ReturnStatus, string> = {
  requested: "Return requested",
  approved: "Return approved",
  rejected: "Return declined",
  completed: "Return completed",
};

const RETURN_TONES: Record<ReturnStatus, Tone> = {
  requested: "warning",
  approved: "info",
  rejected: "danger",
  completed: "success",
};

const route = useRoute();

const order = ref<Order | null>(null);
const returns = ref<Return[]>([]);
const loading = ref(true);
const notFound = ref(false);
const error = ref("");

let requestId = 0;

async function load(id: string) {
  const current = ++requestId;
  loading.value = true;
  notFound.value = false;
  error.value = "";
  try {
    const found = await getMyOrder(id);
    if (current !== requestId) return;
    if (!found) {
      order.value = null;
      notFound.value = true;
      return;
    }
    order.value = found;
    returns.value = await listReturnsForOrder(id).catch(() => []);
  } catch {
    if (current !== requestId) return;
    error.value = "We could not load this order. Please try again.";
  } finally {
    if (current === requestId) loading.value = false;
  }
}

watch(
  () => route.params.id,
  (id) => {
    if (route.name !== "account-order-detail" || typeof id !== "string") return;
    load(id);
  },
  { immediate: true },
);

// A new return is allowed for delivered orders with no open or finished return
const canReturn = computed(
  () =>
    order.value?.status === "delivered" &&
    !returns.value.some((r) => r.status !== "rejected"),
);
</script>

<template>
  <div class="view container">
    <nav class="crumbs" aria-label="Breadcrumb">
      <RouterLink to="/account">My account</RouterLink>
      <span aria-hidden="true">/</span>
      <RouterLink to="/account/orders">Orders</RouterLink>
      <span aria-hidden="true">/</span>
      <span class="current">{{ order?.orderNumber ?? "Order" }}</span>
    </nav>

    <div v-if="loading" class="skel" aria-busy="true">
      <SkeletonBlock height="2rem" width="40%" />
      <SkeletonBlock height="180px" radius="var(--radius-lg)" />
      <SkeletonBlock height="120px" radius="var(--radius-lg)" />
    </div>

    <div v-else-if="error" class="state" role="alert">
      <p>{{ error }}</p>
      <BaseButton @click="load(String(route.params.id))">Try again</BaseButton>
    </div>

    <div v-else-if="notFound || !order" class="state">
      <h1>Order not found</h1>
      <p>We could not find this order in your account.</p>
      <BaseButton to="/account/orders">Back to orders</BaseButton>
    </div>

    <template v-else>
      <header class="head">
        <div>
          <h1>Order {{ order.orderNumber }}</h1>
          <p class="placed">Placed on {{ formatDateTime(order.createdAt) }}</p>
        </div>
        <BaseBadge :tone="getOrderStatusTone(order.status) as Tone">
          {{ formatOrderStatus(order.status) }}
        </BaseBadge>
      </header>

      <div class="grid">
        <section class="panel">
          <h2>Items</h2>
          <ul class="items">
            <li v-for="item in order.items" :key="item.id" class="item">
              <img :src="item.image" alt="" class="item-img" />
              <div class="item-info">
                <p class="item-name">{{ item.name }}</p>
                <p class="item-meta">
                  <template v-if="item.color">{{ item.color }}</template>
                  <template
                    v-if="item.color && item.size && item.size !== 'One size'"
                  >
                    ·
                  </template>
                  <template v-if="item.size && item.size !== 'One size'">{{
                    item.size
                  }}</template>
                </p>
                <p class="item-meta">
                  {{ formatPrice(item.price) }} × {{ item.quantity }}
                </p>
              </div>
              <p class="item-total">
                {{ formatPrice(item.price * item.quantity) }}
              </p>
            </li>
          </ul>

          <dl class="totals">
            <div>
              <dt>Subtotal</dt>
              <dd>{{ formatPrice(order.subtotal) }}</dd>
            </div>
            <div>
              <dt>Shipping</dt>
              <dd>
                {{
                  order.shippingCost === 0
                    ? "Free"
                    : formatPrice(order.shippingCost)
                }}
              </dd>
            </div>
            <div>
              <dt>Tax</dt>
              <dd>{{ formatPrice(order.tax) }}</dd>
            </div>
            <div class="grand">
              <dt>Total</dt>
              <dd>{{ formatPrice(order.total) }}</dd>
            </div>
          </dl>
        </section>

        <aside class="side">
          <section class="panel">
            <h2>Shipping address</h2>
            <address class="address">
              <strong
                >{{ order.shippingAddress.firstName }}
                {{ order.shippingAddress.lastName }}</strong
              >
              <span>{{ order.shippingAddress.line1 }}</span>
              <span v-if="order.shippingAddress.line2">{{
                order.shippingAddress.line2
              }}</span>
              <span>
                {{ order.shippingAddress.city }},
                {{ order.shippingAddress.state }}
                {{ order.shippingAddress.postalCode }}
              </span>
              <span>{{ order.shippingAddress.country }}</span>
            </address>
          </section>

          <section v-if="order.trackingNumber" class="panel">
            <h2>Tracking</h2>
            <p class="track">
              <span v-if="order.carrier">{{ order.carrier }}</span>
              <strong>{{ order.trackingNumber }}</strong>
            </p>
          </section>

          <section
            v-if="order.status === 'payment_pending'"
            class="panel notice"
          >
            <h2>Waiting for payment</h2>
            <p>We have not received payment for this order yet.</p>
          </section>

          <section v-if="returns.length || canReturn" class="panel">
            <h2>Returns</h2>
            <ul v-if="returns.length" class="returns">
              <li v-for="r in returns" :key="r.id">
                <BaseBadge :tone="RETURN_TONES[r.status]">{{
                  RETURN_LABELS[r.status]
                }}</BaseBadge>
                <span class="item-meta">{{ formatDate(r.createdAt) }}</span>
              </li>
            </ul>
            <BaseButton
              v-if="canReturn"
              :to="`/account/orders/${order.id}/return`"
              variant="secondary"
              block
            >
              Request a return
            </BaseButton>
          </section>
        </aside>
      </div>
    </template>
  </div>
</template>

<style scoped>
.crumbs {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-2);
  margin-bottom: var(--space-4);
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

.skel {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
}
.head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: var(--space-4);
  margin-bottom: var(--space-6);
}
.placed {
  margin-top: var(--space-1);
  color: var(--color-text-muted);
  font-size: var(--text-sm);
}

.grid {
  display: grid;
  gap: var(--space-5);
}
.side {
  display: flex;
  flex-direction: column;
  gap: var(--space-5);
}
.panel {
  padding: var(--space-5);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-lg);
}
.panel h2 {
  font-size: var(--text-lg);
  margin-bottom: var(--space-4);
}
.notice {
  background: var(--color-warning-bg);
  border-color: transparent;
  color: var(--color-warning);
}
.notice p {
  font-size: var(--text-sm);
}

.items {
  display: flex;
  flex-direction: column;
}
.item {
  display: grid;
  grid-template-columns: 64px 1fr auto;
  gap: var(--space-4);
  align-items: center;
  padding-block: var(--space-3);
  border-bottom: 1px solid var(--color-border);
}
.item:first-child {
  padding-top: 0;
}
.item-img {
  width: 64px;
  height: 80px;
  object-fit: cover;
  border-radius: var(--radius-sm);
  background: var(--color-surface);
}
.item-name {
  font-weight: 500;
}
.item-meta {
  font-size: var(--text-sm);
  color: var(--color-text-muted);
}
.item-total {
  font-weight: 600;
}

.totals {
  margin-top: var(--space-4);
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
  font-size: var(--text-sm);
}
.totals div {
  display: flex;
  justify-content: space-between;
}
.totals dt {
  color: var(--color-text-muted);
}
.totals .grand {
  padding-top: var(--space-3);
  border-top: 1px solid var(--color-border);
  font-size: var(--text-base);
  font-weight: 600;
}
.totals .grand dt {
  color: var(--color-text);
}

.address {
  display: flex;
  flex-direction: column;
  font-style: normal;
  font-size: var(--text-sm);
  color: var(--color-text-muted);
}
.address strong {
  color: var(--color-text);
}
.track {
  display: flex;
  flex-direction: column;
  font-size: var(--text-sm);
  color: var(--color-text-muted);
}
.track strong {
  color: var(--color-text);
}

.returns {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
  margin-bottom: var(--space-4);
}
.returns li {
  display: flex;
  align-items: center;
  gap: var(--space-3);
}

.state {
  padding: var(--space-8) var(--space-4);
  text-align: center;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--space-3);
}
.state p {
  color: var(--color-text-muted);
}

@media (min-width: 900px) {
  .grid {
    grid-template-columns: 2fr 1fr;
    align-items: start;
  }
}
</style>
