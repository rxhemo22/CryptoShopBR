<script setup lang="ts">
import { computed, onMounted, ref } from "vue";
import { RouterLink } from "vue-router";
import { adminListOrders } from "@/api/admin";
import type { AdminOrder } from "@/api/admin";
import type { OrderStatus } from "@/types/models";
import { formatDate, formatOrderStatus, formatPrice } from "@/utils/format";
import { orderTone } from "@/utils/tone";
import BaseBadge from "@/components/ui/BaseBadge.vue";
import BaseButton from "@/components/ui/BaseButton.vue";
import SkeletonBlock from "@/components/ui/SkeletonBlock.vue";

const STATUSES: OrderStatus[] = [
  "pending",
  "payment_pending",
  "paid",
  "processing",
  "shipped",
  "delivered",
  "cancelled",
  "refunded",
];

const orders = ref<AdminOrder[]>([]);
const loading = ref(true);
const error = ref("");
const search = ref("");
const status = ref("");

async function load() {
  loading.value = true;
  error.value = "";
  try {
    orders.value = await adminListOrders();
  } catch {
    error.value = "We could not load the orders. Please try again.";
  } finally {
    loading.value = false;
  }
}

const filtered = computed(() => {
  const q = search.value.trim().toLowerCase();
  return orders.value.filter((o) => {
    const name =
      `${o.shippingAddress.firstName} ${o.shippingAddress.lastName}`.toLowerCase();
    const matches =
      !q ||
      o.orderNumber.toLowerCase().includes(q) ||
      o.customerEmail.toLowerCase().includes(q) ||
      name.includes(q);
    return matches && (!status.value || o.status === status.value);
  });
});

onMounted(load);
</script>

<template>
  <div>
    <header class="adm-head">
      <div>
        <h1>Orders</h1>
        <p class="adm-sub">
          Open an order to update its status or add tracking.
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
          placeholder="Search order, name or email"
          aria-label="Search orders"
        />
        <select
          v-model="status"
          class="adm-input"
          aria-label="Filter by status"
        >
          <option value="">All statuses</option>
          <option v-for="s in STATUSES" :key="s" :value="s">
            {{ formatOrderStatus(s) }}
          </option>
        </select>
      </div>

      <div v-if="filtered.length === 0" class="adm-state">
        <p>No orders match.</p>
      </div>

      <div v-else class="adm-table-wrap">
        <table class="adm-table">
          <thead>
            <tr>
              <th>Order</th>
              <th>Date</th>
              <th>Customer</th>
              <th>Status</th>
              <th class="num">Total</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="o in filtered" :key="o.id">
              <td>
                <RouterLink :to="`/admin/orders/${o.id}`" class="adm-strong">{{
                  o.orderNumber
                }}</RouterLink>
              </td>
              <td>{{ formatDate(o.createdAt) }}</td>
              <td>
                {{ o.shippingAddress.firstName }}
                {{ o.shippingAddress.lastName }}
                <p class="adm-muted">
                  {{ o.customerEmail }}{{ o.userId ? "" : " (guest)" }}
                </p>
              </td>
              <td>
                <BaseBadge :tone="orderTone(o.status)">{{
                  formatOrderStatus(o.status)
                }}</BaseBadge>
              </td>
              <td class="num">{{ formatPrice(o.total) }}</td>
            </tr>
          </tbody>
        </table>
      </div>
      <p class="adm-count">
        {{ filtered.length }} of {{ orders.length }} orders
      </p>
    </template>
  </div>
</template>
