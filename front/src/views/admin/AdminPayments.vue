<script setup lang="ts">
import { computed, onMounted, ref } from "vue";
import { RouterLink } from "vue-router";
import { adminListPayments } from "@/api/admin";
import type { AdminPayment } from "@/api/admin";
import type { PaymentStatus } from "@/types/models";
import {
  formatDateTime,
  formatPaymentStatus,
  formatPrice,
} from "@/utils/format";
import { paymentTone } from "@/utils/tone";
import BaseBadge from "@/components/ui/BaseBadge.vue";
import BaseButton from "@/components/ui/BaseButton.vue";
import SkeletonBlock from "@/components/ui/SkeletonBlock.vue";

const STATUSES: PaymentStatus[] = [
  "created",
  "pending",
  "paid",
  "failed",
  "expired",
  "cancelled",
  "refunded",
];

const payments = ref<AdminPayment[]>([]);
const loading = ref(true);
const error = ref("");
const status = ref("");

async function load() {
  loading.value = true;
  error.value = "";
  try {
    payments.value = await adminListPayments();
  } catch {
    error.value = "We could not load the payments. Please try again.";
  } finally {
    loading.value = false;
  }
}

const filtered = computed(() =>
  payments.value.filter((p) => !status.value || p.status === status.value),
);

const totals = computed(() => ({
  paid: payments.value
    .filter((p) => p.status === "paid")
    .reduce((sum, p) => sum + p.amount, 0),
  waiting: payments.value.filter((p) => p.status === "pending").length,
  problems: payments.value.filter((p) =>
    ["failed", "expired", "cancelled"].includes(p.status),
  ).length,
}));

onMounted(load);
</script>

<template>
  <div>
    <header class="adm-head">
      <div>
        <h1>Payments</h1>
        <p class="adm-sub">Read-only list of payment attempts.</p>
      </div>
    </header>

    <p class="adm-notice">
      Payment provider not connected yet. In demo mode these rows are generated
      from the order status.
    </p>

    <div v-if="loading" class="adm-skel" aria-busy="true">
      <SkeletonBlock
        v-for="n in 5"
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
      <div class="adm-cards">
        <div class="adm-card">
          <p class="adm-card-label">Paid</p>
          <p class="adm-card-value">{{ formatPrice(totals.paid) }}</p>
        </div>
        <div class="adm-card">
          <p class="adm-card-label">Waiting</p>
          <p class="adm-card-value">{{ totals.waiting }}</p>
          <p class="adm-card-hint">Awaiting customer payment</p>
        </div>
        <div class="adm-card">
          <p class="adm-card-label">Failed or expired</p>
          <p class="adm-card-value">{{ totals.problems }}</p>
        </div>
      </div>

      <div class="adm-toolbar">
        <select
          v-model="status"
          class="adm-input"
          aria-label="Filter by status"
        >
          <option value="">All statuses</option>
          <option v-for="s in STATUSES" :key="s" :value="s">
            {{ formatPaymentStatus(s) }}
          </option>
        </select>
      </div>

      <div v-if="filtered.length === 0" class="adm-state">
        <p>No payments match.</p>
      </div>

      <div v-else class="adm-table-wrap">
        <table class="adm-table">
          <thead>
            <tr>
              <th>Order</th>
              <th>Status</th>
              <th>Provider</th>
              <th>Created</th>
              <th>Expires</th>
              <th class="num">Amount</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="p in filtered" :key="p.id">
              <td>
                <RouterLink
                  :to="`/admin/orders/${p.orderId}`"
                  class="adm-strong"
                  >{{ p.orderNumber }}</RouterLink
                >
              </td>
              <td>
                <BaseBadge :tone="paymentTone(p.status)">{{
                  formatPaymentStatus(p.status)
                }}</BaseBadge>
              </td>
              <td>
                {{ p.provider ?? "—" }}
                <p v-if="p.providerReference" class="adm-muted">
                  {{ p.providerReference }}
                </p>
              </td>
              <td>{{ formatDateTime(p.createdAt) }}</td>
              <td>{{ p.expiresAt ? formatDateTime(p.expiresAt) : "—" }}</td>
              <td class="num">{{ formatPrice(p.amount, p.currency) }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </template>
  </div>
</template>
