<script setup lang="ts">
import { computed, ref, watch } from "vue";
import { RouterLink, useRoute, useRouter } from "vue-router";
import { ApiRequestError } from "@/api/checkout";
import { createPayment, getPaymentOptions, isSafeRedirect } from "@/api/orders";
import type { PaymentOption } from "@/api/orders";
import { useOrderPayment } from "@/composables/useOrderPayment";
import PaymentInstructions from "@/components/payment/PaymentInstructions.vue";
import BaseButton from "@/components/ui/BaseButton.vue";
import SkeletonBlock from "@/components/ui/SkeletonBlock.vue";
import { formatMoney } from "@/utils/format";

const route = useRoute();
const router = useRouter();
const orderNumber = String(route.params.orderNumber);
const { data, loading, error, stale, refresh, update } =
  useOrderPayment(orderNumber);

const options = ref<PaymentOption[]>([]);
const optionsFailed = ref(false);
const selected = ref("");
const creating = ref(false);
const createError = ref("");
let key: string | null = null;

const status = computed(() => data.value?.paymentStatus);
const awaitingChoice = computed(
  () =>
    data.value !== null &&
    !data.value.payment &&
    (status.value === undefined || status.value === "pending"),
);
const awaitingPayment = computed(
  () =>
    !!data.value?.payment &&
    (status.value === "awaiting_payment" || status.value === "pending"),
);

// Once the payment moves past "waiting for the customer", the order page takes over.
watch(
  data,
  (d) => {
    if (!d) return;
    const s = d.paymentStatus;
    const moved =
      s !== undefined && s !== "pending" && s !== "awaiting_payment";
    if (moved || d.orderStatus === "cancelled") {
      void router.replace({ name: "order-status", params: { orderNumber } });
    }
  },
  { immediate: true },
);

async function loadOptions(): Promise<void> {
  optionsFailed.value = false;
  try {
    options.value = await getPaymentOptions();
    if (options.value.length === 1) selected.value = options.value[0].id;
  } catch {
    optionsFailed.value = true;
  }
}

watch(
  awaitingChoice,
  (need) => {
    if (need && options.value.length === 0) void loadOptions();
  },
  { immediate: true },
);

function openHosted(url: string): void {
  if (isSafeRedirect(url)) window.location.assign(url);
  else
    createError.value =
      "We could not open the payment page. Please contact us with your order number.";
}

async function pay(): Promise<void> {
  createError.value = "";
  if (!selected.value) {
    createError.value = "Choose how you want to pay.";
    return;
  }
  if (creating.value) return;
  creating.value = true;
  key ??= crypto.randomUUID();
  try {
    const result = await createPayment(orderNumber, selected.value, key);
    key = null;
    update(result);
    if (result.payment?.hostedUrl) openHosted(result.payment.hostedUrl);
  } catch (e) {
    if (e instanceof ApiRequestError && e.status === 0) {
      createError.value =
        "We could not reach the store server. Check your connection and try again.";
      return; // keep the same key so a retry cannot create two payments
    }
    key = null;
    if (e instanceof ApiRequestError && e.status === 409) {
      await refresh();
      createError.value =
        "This order can no longer be paid. Check its status or contact us.";
    } else if (e instanceof ApiRequestError && e.status === 429) {
      createError.value =
        "Too many attempts. Please wait a minute and try again.";
    } else {
      createError.value = "We could not start the payment. Please try again.";
    }
  } finally {
    creating.value = false;
  }
}
</script>

<template>
  <div class="container page narrow">
    <h1>Pay for order {{ orderNumber }}</h1>

    <div v-if="loading" class="stack" aria-busy="true">
      <SkeletonBlock height="1.5rem" width="60%" />
      <SkeletonBlock height="8rem" />
    </div>

    <div v-else-if="error === 'notfound'" class="msg" role="alert">
      <p>
        We could not open this order on this device. Use the email and order
        number from your confirmation instead.
      </p>
      <BaseButton :to="{ name: 'order-lookup' }" variant="secondary"
        >Track your order</BaseButton
      >
    </div>

    <div v-else-if="error !== 'none' && !data" class="msg" role="alert">
      <p>
        {{
          error === "network"
            ? "We could not reach the store server. Check your connection."
            : "Something went wrong loading your order."
        }}
      </p>
      <BaseButton variant="secondary" @click="refresh()">Try again</BaseButton>
    </div>

    <template v-else-if="data">
      <p v-if="stale" class="stale" role="status">
        We could not refresh just now. You are seeing the last known status.
      </p>

      <p class="total">
        Total due
        <strong>{{ formatMoney(data.totalMinor, data.currency) }}</strong>
      </p>

      <!-- Step 1: choose a payment method -->
      <section
        v-if="awaitingChoice"
        class="card"
        aria-labelledby="choose-title"
      >
        <h2 id="choose-title">How would you like to pay?</h2>
        <p v-if="optionsFailed" class="err" role="alert">
          We could not load payment options.
          <button class="link" type="button" @click="loadOptions()">
            Try again
          </button>
        </p>
        <p v-else-if="options.length === 0" class="muted" role="status">
          Loading payment options&hellip;
        </p>
        <fieldset v-else class="opts">
          <legend class="sr-only">Payment method</legend>
          <label
            v-for="o in options"
            :key="o.id"
            class="opt"
            :class="{ 'opt--on': selected === o.id }"
          >
            <input
              v-model="selected"
              type="radio"
              name="payment-option"
              :value="o.id"
            />
            <span
              ><strong>{{ o.label }}</strong
              ><span class="muted">
                {{ o.asset }} on {{ o.network }}</span
              ></span
            >
          </label>
        </fieldset>
        <p v-if="createError" class="err" role="alert">{{ createError }}</p>
        <BaseButton
          size="lg"
          block
          :loading="creating"
          :disabled="options.length === 0"
          @click="pay"
          >Continue</BaseButton
        >
        <p class="muted">
          We never ask for your wallet's private key or seed phrase.
        </p>
      </section>

      <!-- Step 2a: hosted payment page -->
      <section
        v-else-if="awaitingPayment && data.payment?.hostedUrl"
        class="card"
        aria-labelledby="hosted-title"
      >
        <h2 id="hosted-title">Complete your payment</h2>
        <p>
          Your payment page is ready. We will update this order automatically
          once your payment is confirmed.
        </p>
        <p v-if="createError" class="err" role="alert">{{ createError }}</p>
        <BaseButton size="lg" block @click="openHosted(data.payment.hostedUrl)"
          >Open payment page</BaseButton
        >
      </section>

      <!-- Step 2b: on-page instructions -->
      <PaymentInstructions
        v-else-if="awaitingPayment && data.payment?.instructions"
        :instructions="data.payment.instructions"
        :expires-at="data.payment.expiresAt"
        @expired="refresh()"
      />

      <p v-if="stale === false && awaitingPayment" class="muted" role="status">
        Waiting for your payment. This page checks automatically.
      </p>

      <p class="muted">
        Problem with your payment?
        <RouterLink :to="{ name: 'contact' }">Contact us</RouterLink> and
        include your order number.
      </p>
    </template>
  </div>
</template>

<style scoped>
.narrow {
  max-width: 640px;
}
.stack,
.card {
  display: grid;
  gap: var(--space-4);
  margin-top: var(--space-5);
}
.card {
  background: var(--color-surface);
  border: 1px solid var(--color-line);
  border-radius: var(--radius-lg);
  padding: var(--space-5);
}
.total {
  margin-top: var(--space-3);
  font-size: var(--text-lg);
}
.msg {
  margin-top: var(--space-5);
  display: grid;
  gap: var(--space-4);
  justify-items: start;
}
.stale {
  margin-top: var(--space-3);
  padding: var(--space-3) var(--space-4);
  background: var(--color-warning-soft);
  color: #5c3b00;
  border-radius: var(--radius-md);
}
.muted {
  font-size: var(--text-sm);
  color: var(--color-muted);
}
.err {
  color: var(--color-danger);
  font-weight: 500;
}
.opts {
  border: 0;
  padding: 0;
  display: grid;
  gap: var(--space-3);
}
.opt {
  display: grid;
  grid-template-columns: auto 1fr;
  gap: var(--space-3);
  align-items: center;
  min-height: var(--tap);
  padding: var(--space-3) var(--space-4);
  background: var(--color-surface);
  border: 1px solid var(--color-line);
  border-radius: var(--radius-md);
  cursor: pointer;
}
.opt--on {
  border-color: var(--color-accent);
  box-shadow: inset 0 0 0 1px var(--color-accent);
}
.opt input {
  width: 20px;
  height: 20px;
  accent-color: var(--color-accent);
}
.link {
  background: none;
  border: 0;
  padding: 0;
  text-decoration: underline;
  color: inherit;
}
</style>
