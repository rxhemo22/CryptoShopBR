<script setup lang="ts">
import { onMounted, ref } from "vue";
import { RouterLink } from "vue-router";
import { listMyOrders } from "@/api/orders";
import type { Order } from "@/types/models";
import {
  formatDate,
  formatOrderStatus,
  formatPrice,
  getOrderStatusTone,
} from "@/utils/format";
import BaseBadge from "@/components/ui/BaseBadge.vue";
import BaseButton from "@/components/ui/BaseButton.vue";
import SkeletonBlock from "@/components/ui/SkeletonBlock.vue";

type Tone = "neutral" | "info" | "success" | "warning" | "danger";

const orders = ref<Order[]>([]);
const loading = ref(true);
const error = ref("");

async function load() {
  loading.value = true;
  error.value = "";
  try {
    orders.value = await listMyOrders();
  } catch {
    error.value = "We could not load your orders. Please try again.";
  } finally {
    loading.value = false;
  }
}

function itemCount(order: Order): number {
  return order.items.reduce((sum, i) => sum + i.quantity, 0);
}

onMounted(load);
</script>

<template>
  <div class="view container">
    <nav class="crumbs" aria-label="Breadcrumb">
      <RouterLink to="/account">My account</RouterLink>
      <span aria-hidden="true">/</span>
      <span class="current">Orders</span>
    </nav>

    <h1>My orders</h1>

    <div v-if="loading" class="list" aria-busy="true">
      <SkeletonBlock
        v-for="n in 3"
        :key="n"
        height="110px"
        radius="var(--radius-lg)"
      />
    </div>

    <div v-else-if="error" class="state" role="alert">
      <p>{{ error }}</p>
      <BaseButton @click="load">Try again</BaseButton>
    </div>

    <div v-else-if="orders.length === 0" class="state">
      <h2>No orders yet</h2>
      <p>When you place an order it will show up here.</p>
      <BaseButton to="/products">Start shopping</BaseButton>
    </div>

    <ul v-else class="list">
      <li v-for="o in orders" :key="o.id">
        <RouterLink :to="`/account/orders/${o.id}`" class="order">
          <div class="thumbs">
            <img
              v-for="item in o.items.slice(0, 3)"
              :key="item.id"
              :src="item.image"
              alt=""
              class="thumb"
            />
          </div>

          <div class="meta">
            <p class="number">Order {{ o.orderNumber }}</p>
            <p class="sub">
              {{ formatDate(o.createdAt) }} · {{ itemCount(o) }}
              {{ itemCount(o) === 1 ? "item" : "items" }}
            </p>
          </div>

          <div class="right">
            <BaseBadge :tone="getOrderStatusTone(o.status) as Tone">
              {{ formatOrderStatus(o.status) }}
            </BaseBadge>
            <p class="total">{{ formatPrice(o.total) }}</p>
          </div>
        </RouterLink>
      </li>
    </ul>
  </div>
</template>

<style scoped>
.crumbs {
  display: flex;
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

.list {
  margin-top: var(--space-5);
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
}

.order {
  display: grid;
  grid-template-columns: auto 1fr;
  gap: var(--space-3) var(--space-4);
  align-items: center;
  padding: var(--space-4);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-lg);
  transition:
    border-color var(--transition-fast),
    background var(--transition-fast);
}
.order:hover {
  border-color: var(--color-primary);
  background: var(--color-surface);
}

.thumbs {
  display: flex;
}
.thumb {
  width: 48px;
  height: 60px;
  object-fit: cover;
  border: 2px solid var(--color-bg);
  border-radius: var(--radius-sm);
  background: var(--color-surface);
}
.thumb + .thumb {
  margin-left: -14px;
}

.number {
  font-weight: 600;
}
.sub {
  font-size: var(--text-sm);
  color: var(--color-text-muted);
}

.right {
  grid-column: 1 / -1;
  display: flex;
  align-items: center;
  justify-content: space-between;
}
.total {
  font-weight: 600;
}

.state {
  margin-top: var(--space-6);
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

@media (min-width: 640px) {
  .order {
    grid-template-columns: auto 1fr auto;
  }
  .right {
    grid-column: auto;
    flex-direction: column;
    align-items: flex-end;
    gap: var(--space-2);
  }
}
</style>
