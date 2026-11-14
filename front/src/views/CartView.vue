<script setup lang="ts">
import { useCartStore } from "@/stores/cart";
import CartItemRow from "@/components/cart/CartItemRow.vue";
import CartSummary from "@/components/cart/CartSummary.vue";
import BaseButton from "@/components/ui/BaseButton.vue";

const cart = useCartStore();
</script>

<template>
  <div class="container page">
    <h1>Your cart</h1>

    <div v-if="cart.isEmpty" class="empty">
      <p>Your cart is empty. Find something you like and add it here.</p>
      <BaseButton :to="{ name: 'products' }">Browse the shop</BaseButton>
    </div>

    <div v-else class="layout">
      <ul role="list" class="list">
        <CartItemRow
          v-for="item in cart.items"
          :key="item.variantSku"
          :item="item"
        />
      </ul>
      <aside class="side">
        <CartSummary
          :subtotal-minor="cart.subtotalMinor"
          :item-count="cart.itemCount"
        />
        <BaseButton :to="{ name: 'products' }" variant="ghost" block
          >Continue shopping</BaseButton
        >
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
.list {
  border-top: 1px solid var(--color-line);
}
.side {
  display: grid;
  gap: var(--space-3);
  align-content: start;
  background: var(--color-surface);
  border: 1px solid var(--color-line);
  border-radius: var(--radius-lg);
  padding: var(--space-5);
}
@media (min-width: 900px) {
  .layout {
    grid-template-columns: 1fr 380px;
    align-items: start;
  }
  .side {
    position: sticky;
    top: calc(var(--header-h) + var(--space-4));
  }
}
</style>
