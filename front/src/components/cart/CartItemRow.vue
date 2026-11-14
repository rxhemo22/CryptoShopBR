<script setup lang="ts">
import { computed } from "vue";
import { MAX_PER_LINE, useCartStore } from "@/stores/cart";
import type { CartLine } from "@/stores/cart";
import { formatMoney } from "@/utils/format";

const props = defineProps<{ item: CartLine }>();
const cart = useCartStore();

const atMax = computed(
  () =>
    props.item.quantity >=
    Math.min(MAX_PER_LINE, props.item.maxQuantity ?? MAX_PER_LINE),
);
const lineTotal = computed(() =>
  formatMoney(props.item.unitPriceMinor * props.item.quantity),
);
</script>

<template>
  <li class="row">
    <img
      v-if="item.image"
      class="row__img"
      :src="item.image"
      alt=""
      width="88"
      height="110"
      loading="lazy"
    />
    <div v-else class="row__img row__img--empty" aria-hidden="true" />

    <div class="row__main">
      <p class="row__name">{{ item.name }}</p>
      <p class="row__meta">{{ item.size }} &middot; {{ item.color }}</p>
      <p class="row__meta">{{ formatMoney(item.unitPriceMinor) }} each</p>

      <div class="row__controls">
        <div class="qty" role="group" :aria-label="`Quantity for ${item.name}`">
          <button
            type="button"
            class="qty__btn"
            aria-label="Decrease quantity"
            @click="cart.setQuantity(item.variantSku, item.quantity - 1)"
          >
            &minus;
          </button>
          <span class="qty__value" aria-live="polite">{{ item.quantity }}</span>
          <button
            type="button"
            class="qty__btn"
            aria-label="Increase quantity"
            :disabled="atMax"
            @click="cart.setQuantity(item.variantSku, item.quantity + 1)"
          >
            +
          </button>
        </div>
        <button
          type="button"
          class="row__remove"
          @click="cart.removeItem(item.variantSku)"
        >
          Remove<span class="sr-only">
            {{ item.name }}, {{ item.size }}, {{ item.color }}</span
          >
        </button>
      </div>
      <p v-if="atMax" class="row__limit">Maximum available quantity reached.</p>
    </div>

    <p class="row__total">{{ lineTotal }}</p>
  </li>
</template>

<style scoped>
.row {
  display: grid;
  grid-template-columns: 88px 1fr auto;
  gap: var(--space-4);
  padding-block: var(--space-4);
  border-bottom: 1px solid var(--color-line);
}
.row__img {
  width: 88px;
  height: 110px;
  object-fit: cover;
  border-radius: var(--radius-md);
  background: #e6e8ec;
}
.row__name {
  font-weight: 600;
}
.row__meta {
  font-size: var(--text-sm);
  color: var(--color-muted);
}
.row__controls {
  display: flex;
  align-items: center;
  gap: var(--space-4);
  margin-top: var(--space-3);
  flex-wrap: wrap;
}
.qty {
  display: inline-flex;
  align-items: center;
  border: 1px solid #9aa3af;
  border-radius: var(--radius-md);
  background: var(--color-surface);
}
.qty__btn {
  width: var(--tap);
  height: var(--tap);
  background: none;
  border: 0;
  font-size: var(--text-lg);
  border-radius: var(--radius-md);
}
.qty__btn:disabled {
  opacity: 0.4;
  cursor: not-allowed;
}
.qty__value {
  min-width: 2ch;
  text-align: center;
  font-weight: 600;
}
.row__remove {
  min-height: var(--tap);
  background: none;
  border: 0;
  padding-inline: var(--space-2);
  text-decoration: underline;
  color: var(--color-muted);
}
.row__remove:hover {
  color: var(--color-danger);
}
.row__limit {
  margin-top: var(--space-1);
  font-size: var(--text-xs);
  color: var(--color-warning);
}
.row__total {
  font-weight: 600;
}
</style>
