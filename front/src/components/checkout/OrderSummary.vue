<script setup lang="ts">
import { computed } from "vue";
import type { CartLine } from "@/stores/cart";
import type { CheckoutQuote } from "@/api/checkout";
import { DEFAULT_CURRENCY, formatMoney } from "@/utils/format";

const props = defineProps<{
  items: CartLine[];
  quote: CheckoutQuote | null;
  loading: boolean;
  quoteFailed: boolean;
}>();

const currency = computed(() => props.quote?.currency ?? DEFAULT_CURRENCY);
const money = (minor: number): string => formatMoney(minor, currency.value);
</script>

<template>
  <section class="sum" aria-labelledby="sum-title">
    <h2 id="sum-title" class="sum__title">Order summary</h2>

    <ul role="list" class="sum__items">
      <li v-for="i in items" :key="i.variantSku" class="sum__item">
        <div class="sum__img">
          <img
            v-if="i.image"
            :src="i.image"
            alt=""
            width="56"
            height="70"
            loading="lazy"
          />
          <span class="sum__qty" aria-hidden="true">{{ i.quantity }}</span>
        </div>
        <div class="sum__info">
          <p class="sum__name">{{ i.name }}</p>
          <p class="sum__meta">
            {{ i.size }} &middot; {{ i.color }} &middot; Qty {{ i.quantity }}
          </p>
        </div>
        <p>{{ formatMoney(i.unitPriceMinor * i.quantity, currency) }}</p>
      </li>
    </ul>

    <dl v-if="quote" class="sum__totals" aria-live="polite">
      <div>
        <dt>Subtotal</dt>
        <dd>{{ money(quote.subtotalMinor) }}</dd>
      </div>
      <div>
        <dt>Shipping</dt>
        <dd>{{ money(quote.shippingMinor) }}</dd>
      </div>
      <div>
        <dt>Taxes</dt>
        <dd>{{ money(quote.taxMinor) }}</dd>
      </div>
      <div class="sum__grand">
        <dt>Total</dt>
        <dd>{{ money(quote.totalMinor) }}</dd>
      </div>
    </dl>
    <p v-else-if="loading" class="sum__note" role="status">
      Calculating your total&hellip;
    </p>
    <p v-else-if="quoteFailed" class="sum__note sum__note--error" role="alert">
      We could not calculate your total. Check your connection and try changing
      the delivery option.
    </p>
    <p v-else class="sum__note">
      Choose a country and delivery option to see your total.
    </p>

    <p class="sum__note">
      The final amount is confirmed by our server before you pay.
    </p>
  </section>
</template>

<style scoped>
.sum {
  background: var(--color-surface);
  border: 1px solid var(--color-line);
  border-radius: var(--radius-lg);
  padding: var(--space-5);
  display: grid;
  gap: var(--space-4);
}
.sum__title {
  font-size: var(--text-xl);
}
.sum__items {
  display: grid;
  gap: var(--space-4);
}
.sum__item {
  display: grid;
  grid-template-columns: 56px 1fr auto;
  gap: var(--space-3);
  align-items: center;
}
.sum__img {
  position: relative;
  width: 56px;
  height: 70px;
  background: #e6e8ec;
  border-radius: var(--radius-sm);
}
.sum__img img {
  width: 56px;
  height: 70px;
  object-fit: cover;
  border-radius: var(--radius-sm);
}
.sum__qty {
  position: absolute;
  top: -6px;
  right: -6px;
  min-width: 20px;
  height: 20px;
  padding-inline: 5px;
  border-radius: var(--radius-pill);
  background: var(--color-ink);
  color: #fff;
  font-size: 11px;
  line-height: 20px;
  text-align: center;
}
.sum__name {
  font-weight: 600;
}
.sum__meta {
  font-size: var(--text-sm);
  color: var(--color-muted);
}
.sum__totals {
  display: grid;
  gap: var(--space-2);
  padding-top: var(--space-4);
  border-top: 1px solid var(--color-line);
}
.sum__totals div {
  display: flex;
  justify-content: space-between;
}
.sum__grand {
  font-size: var(--text-lg);
  font-weight: 700;
  padding-top: var(--space-2);
}
.sum__note {
  font-size: var(--text-sm);
  color: var(--color-muted);
}
.sum__note--error {
  color: var(--color-danger);
  font-weight: 500;
}
</style>
