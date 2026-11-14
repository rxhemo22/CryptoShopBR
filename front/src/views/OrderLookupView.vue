<script setup lang="ts">
import { ref } from "vue";
import { ApiRequestError, lookupOrder } from "@/api/checkout";
import type { OrderLookupResult } from "@/api/checkout";
import BaseInput from "@/components/ui/BaseInput.vue";
import BaseButton from "@/components/ui/BaseButton.vue";
import BaseBadge from "@/components/ui/BaseBadge.vue";
import {
  formatDate,
  formatMoney,
  orderStatusLabel,
  orderStatusTone,
  paymentStatusLabel,
  paymentStatusTone,
} from "@/utils/format";

const email = ref("");
const orderNumber = ref("");
const loading = ref(false);
const error = ref("");
const result = ref<OrderLookupResult | null>(null);

async function submit(): Promise<void> {
  error.value = "";
  result.value = null;
  if (!email.value.trim() || !orderNumber.value.trim()) {
    error.value = "Enter both your email and your order number.";
    return;
  }
  loading.value = true;
  try {
    result.value = await lookupOrder(
      email.value.trim(),
      orderNumber.value.trim(),
    );
  } catch (e) {
    if (e instanceof ApiRequestError && e.status === 404) {
      error.value =
        "We could not find an order with those details. Check them and try again.";
    } else if (e instanceof ApiRequestError && e.status === 429) {
      error.value = "Too many attempts. Please wait a minute and try again.";
    } else if (e instanceof ApiRequestError && e.status === 0) {
      error.value =
        "We could not reach the store server. Check your connection and try again.";
    } else {
      error.value = "Something went wrong. Please try again.";
    }
  } finally {
    loading.value = false;
  }
}
</script>

<template>
  <div class="container page narrow">
    <h1>Track your order</h1>
    <p class="lead">
      Enter the email you used at checkout and your order number.
    </p>

    <form class="form" novalidate @submit.prevent="submit">
      <p v-if="error" class="alert" role="alert">{{ error }}</p>
      <BaseInput
        v-model="email"
        label="Email"
        type="email"
        required
        autocomplete="email"
        inputmode="email"
      />
      <BaseInput
        v-model="orderNumber"
        label="Order number"
        required
        autocomplete="off"
      />
      <BaseButton type="submit" :loading="loading">Find my order</BaseButton>
    </form>

    <section
      v-if="result"
      class="result"
      aria-live="polite"
      aria-labelledby="result-title"
    >
      <h2 id="result-title">Order {{ result.orderNumber }}</h2>
      <p class="meta">Placed {{ formatDate(result.createdAt) }}</p>

      <p class="badges">
        <BaseBadge :tone="orderStatusTone(result.status)">{{
          orderStatusLabel(result.status)
        }}</BaseBadge>
        <BaseBadge
          v-if="result.paymentStatus"
          :tone="paymentStatusTone(result.paymentStatus)"
        >
          Payment: {{ paymentStatusLabel(result.paymentStatus) }}
        </BaseBadge>
      </p>

      <p
        v-if="
          result.paymentStatus === 'processing' ||
          result.paymentStatus === 'confirming'
        "
        class="meta"
      >
        Your payment has been seen but is not confirmed yet. This can take a
        while. We will email you when it is confirmed.
      </p>
      <p v-if="result.trackingNumber" class="meta">
        Tracking number: <strong>{{ result.trackingNumber }}</strong><span
          v-if="result.carrier"
        >
          ({{ result.carrier }})</span
        >
      </p>

      <ul role="list" class="items">
        <li v-for="(i, idx) in result.items" :key="idx">
          <span
            >{{ i.name }}
            <span class="meta"
              >{{ i.size }} &middot; {{ i.color }} &middot; Qty
              {{ i.quantity }}</span
            ></span
          >
          <span>{{
            formatMoney(i.unitPriceMinor * i.quantity, result.currency)
          }}</span>
        </li>
      </ul>
      <p class="total">
        <span>Total</span
        ><strong>{{ formatMoney(result.totalMinor, result.currency) }}</strong>
      </p>
    </section>
  </div>
</template>

<style scoped>
.narrow {
  max-width: 640px;
}
.lead {
  margin-top: var(--space-3);
  color: var(--color-muted);
}
.form {
  margin-top: var(--space-5);
  display: grid;
  gap: var(--space-4);
  justify-items: start;
}
.form > :not(.alert):not(button) {
  width: 100%;
}
.alert {
  width: 100%;
  padding: var(--space-3) var(--space-4);
  background: var(--color-danger-soft);
  color: var(--color-danger);
  border-radius: var(--radius-md);
  font-weight: 500;
}
.result {
  margin-top: var(--space-7);
  background: var(--color-surface);
  border: 1px solid var(--color-line);
  border-radius: var(--radius-lg);
  padding: var(--space-5);
  display: grid;
  gap: var(--space-3);
}
.meta {
  font-size: var(--text-sm);
  color: var(--color-muted);
}
.badges {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-2);
}
.items {
  display: grid;
  gap: var(--space-3);
  padding-top: var(--space-3);
  border-top: 1px solid var(--color-line);
}
.items li {
  display: flex;
  justify-content: space-between;
  gap: var(--space-4);
}
.items .meta {
  display: block;
}
.total {
  display: flex;
  justify-content: space-between;
  font-size: var(--text-lg);
  padding-top: var(--space-3);
  border-top: 1px solid var(--color-line);
}
</style>
