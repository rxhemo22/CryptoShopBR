<script setup lang="ts">
import { computed } from "vue";
import { RouterLink, useRoute } from "vue-router";
import { useOrderPayment } from "@/composables/useOrderPayment";
import PaymentStatusBadge from "@/components/payment/PaymentStatusBadge.vue";
import BaseBadge from "@/components/ui/BaseBadge.vue";
import BaseButton from "@/components/ui/BaseButton.vue";
import SkeletonBlock from "@/components/ui/SkeletonBlock.vue";
import {
  formatDate,
  formatMoney,
  orderStatusLabel,
  orderStatusTone,
} from "@/utils/format";
import type { PaymentStatus } from "@/types/models";

const route = useRoute();
const orderNumber = String(route.params.orderNumber);
const { data, loading, error, stale, refresh } = useOrderPayment(orderNumber);

interface Copy {
  title: string;
  body: string;
}

const COPY: Record<PaymentStatus, Copy> = {
  pending: {
    title: "Payment not started",
    body: "Your order is created but no payment has been started yet.",
  },
  awaiting_payment: {
    title: "Waiting for your payment",
    body: "We have not received your payment yet.",
  },
  processing: {
    title: "We can see your payment",
    body: "Your payment is on its way but is not confirmed yet. This is not final. Please do not pay again.",
  },
  confirming: {
    title: "Waiting for confirmations",
    body: "Your payment was seen and is waiting for enough network confirmations. This can take some time. Please do not pay again.",
  },
  paid: {
    title: "Payment confirmed",
    body: "We have received and verified your payment.",
  },
  underpaid: {
    title: "Payment is less than the amount due",
    body: "The amount we received is lower than the total. Your order cannot continue until this is resolved. Please contact us with your order number.",
  },
  overpaid: {
    title: "Payment is more than the amount due",
    body: "We received more than the total. Please contact us with your order number about the difference.",
  },
  expired: {
    title: "Payment window expired",
    body: "We did not receive a confirmed payment in time. If you already sent funds, contact us with your order number and the transaction reference.",
  },
  failed: {
    title: "Payment failed",
    body: "The payment did not go through. If you were charged or sent funds, contact us with your order number.",
  },
  cancelled: {
    title: "Payment cancelled",
    body: "This payment was cancelled.",
  },
  refunded: {
    title: "Payment refunded",
    body: "This order has been refunded.",
  },
  partially_refunded: {
    title: "Payment partially refunded",
    body: "Part of this order has been refunded.",
  },
};

const copy = computed<Copy>(() => {
  const d = data.value;
  if (!d) return { title: "", body: "" };
  if (d.paymentStatus) return COPY[d.paymentStatus];
  if (d.orderStatus === "cancelled")
    return {
      title: "Order cancelled",
      body: "This order was cancelled and no payment was taken.",
    };
  return COPY.pending;
});

const canPay = computed(() => {
  const d = data.value;
  return (
    !!d &&
    d.orderStatus !== "cancelled" &&
    (!d.paymentStatus ||
      d.paymentStatus === "pending" ||
      d.paymentStatus === "awaiting_payment")
  );
});

const showProgress = computed(() => {
  const p = data.value?.payment;
  return (
    !!p &&
    p.confirmations !== undefined &&
    p.requiredConfirmations !== undefined &&
    data.value?.paymentStatus !== "paid"
  );
});
</script>

<template>
  <div class="container page narrow">
    <div v-if="loading" class="stack" aria-busy="true">
      <SkeletonBlock height="2rem" width="70%" />
      <SkeletonBlock height="6rem" />
    </div>

    <div v-else-if="error === 'notfound'" class="msg" role="alert">
      <h1>We could not open this order</h1>
      <p>
        Use the email and order number from your confirmation to look it up.
      </p>
      <BaseButton :to="{ name: 'order-lookup' }">Track your order</BaseButton>
    </div>

    <div v-else-if="!data" class="msg" role="alert">
      <h1>We could not load your order</h1>
      <p>
        {{
          error === "network"
            ? "We could not reach the store server. Check your connection."
            : "Something went wrong."
        }}
      </p>
      <BaseButton variant="secondary" @click="refresh()">Try again</BaseButton>
    </div>

    <template v-else>
      <p v-if="stale" class="stale" role="status">
        We could not refresh just now. You are seeing the last known status.
      </p>

      <div class="status" role="status" aria-live="polite">
        <h1>{{ copy.title }}</h1>
        <p class="body">{{ copy.body }}</p>
        <p class="badges">
          <PaymentStatusBadge
            v-if="data.paymentStatus"
            :status="data.paymentStatus"
          />
          <BaseBadge :tone="orderStatusTone(data.orderStatus)"
            >Order: {{ orderStatusLabel(data.orderStatus) }}</BaseBadge
          >
        </p>
        <p v-if="showProgress" class="body">
          Confirmations: {{ data.payment?.confirmations }} of
          {{ data.payment?.requiredConfirmations }}
        </p>
        <p
          v-if="
            data.payment?.amountReceived &&
            (data.paymentStatus === 'underpaid' ||
              data.paymentStatus === 'overpaid')
          "
          class="body"
        >
          Amount received: {{ data.payment.amountReceived }}
          {{ data.payment.asset }}
        </p>
      </div>

      <BaseButton
        v-if="canPay"
        :to="{ name: 'payment', params: { orderNumber } }"
        size="lg"
        >Go to payment</BaseButton
      >

      <section class="card" aria-labelledby="order-title">
        <h2 id="order-title">Order {{ data.orderNumber }}</h2>
        <p class="muted">Placed {{ formatDate(data.createdAt) }}</p>
        <dl v-if="data.payment?.transactionRef" class="ref">
          <dt>Transaction reference</dt>
          <dd>{{ data.payment.transactionRef }}</dd>
        </dl>

        <ul role="list" class="items">
          <li v-for="(i, idx) in data.items" :key="idx">
            <span
              >{{ i.name
              }}<span class="muted block"
                >{{ i.size }} &middot; {{ i.color }} &middot; Qty
                {{ i.quantity }}</span
              ></span
            >
            <span>{{
              formatMoney(i.unitPriceMinor * i.quantity, data.currency)
            }}</span>
          </li>
        </ul>

        <dl class="totals">
          <div>
            <dt>Subtotal</dt>
            <dd>{{ formatMoney(data.subtotalMinor, data.currency) }}</dd>
          </div>
          <div>
            <dt>Shipping</dt>
            <dd>{{ formatMoney(data.shippingMinor, data.currency) }}</dd>
          </div>
          <div>
            <dt>Taxes</dt>
            <dd>{{ formatMoney(data.taxMinor, data.currency) }}</dd>
          </div>
          <div class="grand">
            <dt>Total</dt>
            <dd>{{ formatMoney(data.totalMinor, data.currency) }}</dd>
          </div>
        </dl>
      </section>

      <section class="next" aria-labelledby="next-title">
        <h2 id="next-title">What happens next</h2>
        <ul>
          <li>
            Keep your order number: <strong>{{ data.orderNumber }}</strong>.
          </li>
          <li>
            This page updates by itself. You can also come back any time with
            <RouterLink :to="{ name: 'order-lookup' }"
              >Track your order</RouterLink
            >.
          </li>
          <li>
            Questions?
            <RouterLink :to="{ name: 'contact' }">Contact us</RouterLink> with
            your order number.
          </li>
        </ul>
      </section>
    </template>
  </div>
</template>

<style scoped>
.narrow {
  max-width: 680px;
  display: grid;
  gap: var(--space-5);
}
.stack {
  display: grid;
  gap: var(--space-4);
}
.msg {
  display: grid;
  gap: var(--space-4);
  justify-items: start;
}
.stale {
  padding: var(--space-3) var(--space-4);
  background: var(--color-warning-soft);
  color: #5c3b00;
  border-radius: var(--radius-md);
}
.status {
  display: grid;
  gap: var(--space-3);
}
.body {
  max-width: 60ch;
}
.badges {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-2);
}
.card {
  display: grid;
  gap: var(--space-3);
  background: var(--color-surface);
  border: 1px solid var(--color-line);
  border-radius: var(--radius-lg);
  padding: var(--space-5);
}
.muted {
  font-size: var(--text-sm);
  color: var(--color-muted);
}
.block {
  display: block;
}
.ref dt {
  font-size: var(--text-sm);
  color: var(--color-muted);
  font-weight: 600;
}
.ref dd {
  margin: 0;
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  overflow-wrap: anywhere;
  word-break: break-all;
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
.totals {
  display: grid;
  gap: var(--space-2);
  padding-top: var(--space-3);
  border-top: 1px solid var(--color-line);
}
.totals div {
  display: flex;
  justify-content: space-between;
}
.grand {
  font-weight: 700;
  font-size: var(--text-lg);
}
.next ul {
  padding-left: var(--space-5);
  display: grid;
  gap: var(--space-2);
  margin-top: var(--space-3);
}
</style>
