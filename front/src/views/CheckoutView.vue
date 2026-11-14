<script setup lang="ts">
import { computed, nextTick, onMounted, reactive, ref, watch } from "vue";
import { useRouter } from "vue-router";
import { useCartStore } from "@/stores/cart";
import { useUiStore } from "@/stores/ui";
import {
  ApiRequestError,
  createOrder,
  getCountries,
  getQuote,
  getShippingMethods,
} from "@/api/checkout";
import type { CheckoutQuote, ShippingMethodOption } from "@/api/checkout";
import { saveOrderToken } from "@/api/payments";
import type { Address } from "@/types/models";
import type { SelectOption } from "@/types/ui";
import CustomerForm from "@/components/checkout/CustomerForm.vue";
import ShippingForm from "@/components/checkout/ShippingForm.vue";
import ShippingMethodPicker from "@/components/checkout/ShippingMethodPicker.vue";
import OrderSummary from "@/components/checkout/OrderSummary.vue";
import BaseButton from "@/components/ui/BaseButton.vue";

const router = useRouter();
const cart = useCartStore();
const ui = useUiStore();

const emptyAddress = (): Address => ({
  firstName: "",
  lastName: "",
  line1: "",
  line2: "",
  city: "",
  state: "",
  postalCode: "",
  country: "",
  phone: "",
});

const form = reactive({
  email: "",
  shipping: emptyAddress(),
  billing: emptyAddress(),
  billingSame: true,
  shippingMethodId: "",
});

const errors = ref<Record<string, string>>({});
const pageError = ref("");
const countries = ref<SelectOption[]>([]);
const methods = ref<ShippingMethodOption[]>([]);
const quote = ref<CheckoutQuote | null>(null);

const loadingMethods = ref(false);
const methodsFailed = ref(false);
const loadingQuote = ref(false);
const quoteFailed = ref(false);
const submitting = ref(false);

let idempotencyKey: string | null = null;
let methodsRequest = 0;
let quoteRequest = 0;

const hasCountry = computed(() => form.shipping.country !== "");
const formEl = ref<HTMLFormElement | null>(null);

onMounted(async () => {
  try {
    const list = await getCountries();
    countries.value = list.map((c) => ({ value: c.code, label: c.name }));
  } catch {
    pageError.value =
      "We could not reach the store server. Check your connection and refresh the page.";
  }
});

watch(
  () => form.shipping.country,
  async (country) => {
    form.shippingMethodId = "";
    methods.value = [];
    quote.value = null;
    methodsFailed.value = false;
    if (!country) return;

    const id = ++methodsRequest;
    loadingMethods.value = true;
    try {
      const result = await getShippingMethods(country);
      if (id !== methodsRequest) return;
      methods.value = result;
      if (result.length === 1) form.shippingMethodId = result[0].id;
    } catch {
      if (id === methodsRequest) methodsFailed.value = true;
    } finally {
      if (id === methodsRequest) loadingMethods.value = false;
    }
  },
);

async function refreshQuote(): Promise<void> {
  quote.value = null;
  quoteFailed.value = false;
  if (!form.shipping.country || !form.shippingMethodId || cart.isEmpty) return;

  const id = ++quoteRequest;
  loadingQuote.value = true;
  try {
    const result = await getQuote(
      cart.items.map((i) => ({
        variantSku: i.variantSku,
        quantity: i.quantity,
      })),
      form.shipping.country,
      form.shippingMethodId,
    );
    if (id === quoteRequest) quote.value = result;
  } catch (e) {
    if (id !== quoteRequest) return;
    if (e instanceof ApiRequestError && e.corrections.length > 0)
      handleCorrections(e);
    else quoteFailed.value = true;
  } finally {
    if (id === quoteRequest) loadingQuote.value = false;
  }
}

watch(
  () => [
    form.shippingMethodId,
    cart.items.map((i) => `${i.variantSku}:${i.quantity}`).join(","),
  ],
  refreshQuote,
);

function handleCorrections(e: ApiRequestError): void {
  const notices = cart.applyServerCorrections(e.corrections);
  pageError.value = notices.length
    ? "Some items in your cart changed. Please review your cart and continue."
    : "We could not confirm your cart. Please review it and try again.";
  notices.forEach((n) => ui.addToast("info", "Cart updated", n));
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function validateAddress(
  a: Address,
  prefix: "shipping" | "billing",
  out: Record<string, string>,
): void {
  if (!a.firstName.trim()) out[`${prefix}.firstName`] = "Enter a first name.";
  if (!a.lastName.trim()) out[`${prefix}.lastName`] = "Enter a last name.";
  if (!a.line1.trim()) out[`${prefix}.line1`] = "Enter a street address.";
  if (!a.city.trim()) out[`${prefix}.city`] = "Enter a city.";
  if (!a.postalCode.trim())
    out[`${prefix}.postalCode`] = "Enter a postal code.";
  if (!a.country) out[`${prefix}.country`] = "Choose a country.";
}

function validate(): boolean {
  const out: Record<string, string> = {};
  if (!EMAIL_RE.test(form.email.trim()))
    out.email = "Enter a valid email address.";
  validateAddress(form.shipping, "shipping", out);
  if (!form.billingSame) validateAddress(form.billing, "billing", out);
  if (!form.shippingMethodId)
    out.shippingMethodId = "Choose a delivery option.";
  errors.value = out;
  return Object.keys(out).length === 0;
}

function mapServerField(field: string): string {
  return field
    .replace(/^shippingAddress\./, "shipping.")
    .replace(/^billingAddress\./, "billing.");
}

async function focusFirstError(): Promise<void> {
  await nextTick();
  const el = formEl.value?.querySelector<HTMLElement>(
    '[aria-invalid="true"], .note--error',
  );
  el?.scrollIntoView({ block: "center" });
  if (el && "focus" in el) el.focus();
}

async function submit(): Promise<void> {
  pageError.value = "";
  if (!validate()) {
    await focusFirstError();
    return;
  }
  if (submitting.value) return;

  submitting.value = true;
  idempotencyKey ??= crypto.randomUUID();
  try {
    const order = await createOrder(
      {
        email: form.email.trim(),
        items: cart.items.map((i) => ({
          variantSku: i.variantSku,
          quantity: i.quantity,
        })),
        shippingAddress: { ...form.shipping },
        billingAddress: form.billingSame ? undefined : { ...form.billing },
        shippingMethodId: form.shippingMethodId,
      },
      idempotencyKey,
    );
    saveOrderToken(order.orderNumber, order.accessToken);
    cart.clear();
    idempotencyKey = null;
    await router.push({
      name: "payment",
      params: { orderNumber: order.orderNumber },
    });
  } catch (e) {
    if (!(e instanceof ApiRequestError)) {
      pageError.value = "Something went wrong. Please try again.";
    } else if (e.status === 0) {
      // Network failure: keep the same key so a retry cannot create a duplicate order.
      pageError.value =
        "We could not reach the store server. Your details are still here. Check your connection and try again.";
    } else {
      idempotencyKey = null; // the request will change, so use a fresh key next time
      if (e.status === 409 && e.corrections.length > 0) {
        handleCorrections(e);
      } else if (e.status === 422 && e.fieldErrors.length > 0) {
        const mapped: Record<string, string> = {};
        e.fieldErrors.forEach((fe) => {
          mapped[mapServerField(fe.field)] = fe.message;
        });
        errors.value = mapped;
        pageError.value = "Please fix the highlighted fields.";
        await focusFirstError();
      } else if (e.status === 429) {
        pageError.value =
          "Too many attempts. Please wait a minute and try again.";
      } else {
        pageError.value = "We could not place your order. Please try again.";
      }
    }
  } finally {
    submitting.value = false;
  }
}
</script>

<template>
  <div class="container page">
    <h1>Checkout</h1>

    <div v-if="cart.isEmpty" class="empty">
      <p>Your cart is empty.</p>
      <BaseButton :to="{ name: 'products' }">Browse the shop</BaseButton>
    </div>

    <div v-else class="layout">
      <form ref="formEl" class="form" novalidate @submit.prevent="submit">
        <p v-if="pageError" class="alert" role="alert">{{ pageError }}</p>

        <CustomerForm v-model:email="form.email" :error="errors.email" />

        <ShippingForm
          v-model="form.shipping"
          prefix="shipping"
          legend="Shipping address"
          :countries="countries"
          :errors="errors"
        />

        <ShippingMethodPicker
          v-model="form.shippingMethodId"
          :methods="methods"
          :has-country="hasCountry"
          :loading="loadingMethods"
          :load-failed="methodsFailed"
          :error="errors.shippingMethodId"
        />

        <div class="billing">
          <label class="check">
            <input v-model="form.billingSame" type="checkbox" />
            <span>Billing address is the same as shipping</span>
          </label>
          <ShippingForm
            v-if="!form.billingSame"
            v-model="form.billing"
            prefix="billing"
            legend="Billing address"
            :countries="countries"
            :errors="errors"
          />
        </div>

        <div class="pay">
          <p class="pay__note">
            You pay with cryptocurrency on the next step. Your order is created
            now and your items are held for a limited time.
          </p>
          <BaseButton type="submit" size="lg" block :loading="submitting"
            >Continue to payment</BaseButton
          >
        </div>
      </form>

      <aside class="side">
        <OrderSummary
          :items="cart.items"
          :quote="quote"
          :loading="loadingQuote"
          :quote-failed="quoteFailed"
        />
      </aside>
    </div>
  </div>
</template>

<style scoped>
.empty {
  margin-top: var(--space-5);
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: var(--space-4);
}
.layout {
  margin-top: var(--space-5);
  display: grid;
  gap: var(--space-6);
}
.form {
  display: grid;
  gap: var(--space-6);
}
.alert {
  padding: var(--space-3) var(--space-4);
  background: var(--color-danger-soft);
  color: var(--color-danger);
  border-radius: var(--radius-md);
  font-weight: 500;
}
.billing {
  display: grid;
  gap: var(--space-4);
}
.check {
  display: flex;
  align-items: center;
  gap: var(--space-3);
  min-height: var(--tap);
  cursor: pointer;
}
.check input {
  width: 20px;
  height: 20px;
  accent-color: var(--color-accent);
}
.pay {
  display: grid;
  gap: var(--space-3);
}
.pay__note {
  font-size: var(--text-sm);
  color: var(--color-muted);
}
.side {
  order: -1;
}
@media (min-width: 960px) {
  .layout {
    grid-template-columns: 1fr 400px;
    align-items: start;
  }
  .side {
    order: 0;
    position: sticky;
    top: calc(var(--header-h) + var(--space-4));
  }
}
</style>
