<script setup lang="ts">
import { computed, onMounted, ref } from "vue";
import { RouterLink } from "vue-router";
import { getDashboard } from "@/api/admin";
import type { DashboardData } from "@/api/admin";
import { formatDate, formatOrderStatus, formatPrice } from "@/utils/format";
import { orderTone } from "@/utils/tone";
import BaseBadge from "@/components/ui/BaseBadge.vue";
import BaseButton from "@/components/ui/BaseButton.vue";
import SkeletonBlock from "@/components/ui/SkeletonBlock.vue";

const data = ref<DashboardData | null>(null);
const loading = ref(true);
const error = ref("");

async function load() {
  loading.value = true;
  error.value = "";
  try {
    data.value = await getDashboard();
  } catch {
    error.value = "We could not load the dashboard. Please try again.";
  } finally {
    loading.value = false;
  }
}

const cards = computed(() => {
  const d = data.value;
  if (!d) return [];
  return [
    {
      label: "Revenue",
      value: formatPrice(d.revenue),
      hint: "Paid orders",
      to: "/admin/payments",
    },
    {
      label: "Orders",
      value: String(d.orderCount),
      hint: "All time",
      to: "/admin/orders",
    },
    {
      label: "To fulfil",
      value: String(d.awaitingFulfilment),
      hint: "Paid or processing",
      to: "/admin/orders",
    },
    {
      label: "Open returns",
      value: String(d.openReturns),
      hint: "Waiting for review",
      to: "/admin/returns",
    },
    {
      label: "Customers",
      value: String(d.customerCount),
      hint: "Registered",
      to: "/admin/customers",
    },
    {
      label: "Low stock",
      value: String(d.lowStockCount),
      hint: "Variants to restock",
      to: "/admin/inventory?low=1",
    },
  ];
});

const maxDay = computed(() =>
  Math.max(1, ...(data.value?.revenueByDay.map((d) => d.cents) ?? [0])),
);

onMounted(load);
</script>

<template>
  <div>
    <header class="adm-head">
      <div>
        <h1>Dashboard</h1>
        <p class="adm-sub">A quick look at how the store is doing.</p>
      </div>
    </header>

    <div v-if="loading" class="adm-skel" aria-busy="true">
      <SkeletonBlock height="90px" radius="var(--radius-lg)" />
      <SkeletonBlock height="200px" radius="var(--radius-lg)" />
    </div>

    <div v-else-if="error" class="adm-state" role="alert">
      <p>{{ error }}</p>
      <BaseButton @click="load">Try again</BaseButton>
    </div>

    <template v-else-if="data">
      <div class="adm-cards">
        <RouterLink
          v-for="c in cards"
          :key="c.label"
          :to="c.to"
          class="adm-card"
        >
          <p class="adm-card-label">{{ c.label }}</p>
          <p class="adm-card-value">{{ c.value }}</p>
          <p class="adm-card-hint">{{ c.hint }}</p>
        </RouterLink>
      </div>

      <section class="adm-panel">
        <h2>Revenue, last 7 days</h2>
        <div
          class="adm-bars"
          role="img"
          aria-label="Revenue per day for the last 7 days"
        >
          <div
            v-for="d in data.revenueByDay"
            :key="d.label"
            class="adm-bar-col"
          >
            <span class="adm-bar-val">{{
              d.cents ? formatPrice(d.cents) : ""
            }}</span>
            <div
              class="adm-bar"
              :style="{ height: `${(d.cents / maxDay) * 100}%` }"
            />
            <span class="adm-bar-label">{{ d.label }}</span>
          </div>
        </div>
      </section>

      <section class="adm-panel">
        <h2>Recent orders</h2>
        <div class="adm-table-wrap">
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
              <tr v-for="o in data.recentOrders" :key="o.id">
                <td>
                  <RouterLink
                    :to="`/admin/orders/${o.id}`"
                    class="adm-strong"
                    >{{ o.orderNumber }}</RouterLink
                  >
                </td>
                <td>{{ formatDate(o.createdAt) }}</td>
                <td>{{ o.customerEmail }}</td>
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
      </section>
    </template>
  </div>
</template>
