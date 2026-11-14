<script setup lang="ts">
import { nextTick, ref, watch } from "vue";
import { RouterLink, useRoute } from "vue-router";
import { useCartStore } from "@/stores/cart";
import CartItemRow from "./CartItemRow.vue";
import CartSummary from "./CartSummary.vue";
import BaseButton from "@/components/ui/BaseButton.vue";

const cart = useCartStore();
const route = useRoute();
const closeBtn = ref<HTMLButtonElement | null>(null);

watch(
  () => cart.drawerOpen,
  async (open) => {
    document.body.style.overflow = open ? "hidden" : "";
    if (open) {
      await nextTick();
      closeBtn.value?.focus();
    }
  },
);
watch(
  () => route.fullPath,
  () => cart.closeDrawer(),
);
</script>

<template>
  <Teleport to="body">
    <div
      v-if="cart.drawerOpen"
      class="drawer"
      @keydown.esc="cart.closeDrawer()"
    >
      <div class="drawer__backdrop" @click="cart.closeDrawer()" />
      <aside
        class="drawer__panel"
        role="dialog"
        aria-modal="true"
        aria-labelledby="drawer-title"
      >
        <header class="drawer__head">
          <h2 id="drawer-title">Your cart</h2>
          <button
            ref="closeBtn"
            type="button"
            class="drawer__close"
            aria-label="Close cart"
            @click="cart.closeDrawer()"
          >
            <svg
              width="22"
              height="22"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="2"
              stroke-linecap="round"
              aria-hidden="true"
            >
              <path d="M6 6l12 12M18 6 6 18" />
            </svg>
          </button>
        </header>

        <div v-if="cart.isEmpty" class="drawer__empty">
          <p>Your cart is empty.</p>
          <BaseButton
            :to="{ name: 'products' }"
            variant="secondary"
            @click="cart.closeDrawer()"
            >Browse the shop</BaseButton
          >
        </div>

        <template v-else>
          <ul role="list" class="drawer__list">
            <CartItemRow
              v-for="item in cart.items"
              :key="item.variantSku"
              :item="item"
            />
          </ul>
          <footer class="drawer__foot">
            <CartSummary
              :subtotal-minor="cart.subtotalMinor"
              :item-count="cart.itemCount"
              @navigate="cart.closeDrawer()"
            />
            <RouterLink
              to="/cart"
              class="drawer__link"
              @click="cart.closeDrawer()"
              >View full cart</RouterLink
            >
          </footer>
        </template>
      </aside>
    </div>
  </Teleport>
</template>

<style scoped>
.drawer {
  position: fixed;
  inset: 0;
  z-index: 200;
}
.drawer__backdrop {
  position: absolute;
  inset: 0;
  background: rgba(28, 35, 48, 0.5);
}
.drawer__panel {
  position: absolute;
  top: 0;
  right: 0;
  bottom: 0;
  width: min(100vw, 440px);
  display: flex;
  flex-direction: column;
  background: var(--color-surface);
}
.drawer__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: var(--space-4) var(--space-5);
  border-bottom: 1px solid var(--color-line);
}
.drawer__close {
  display: flex;
  align-items: center;
  justify-content: center;
  width: var(--tap);
  height: var(--tap);
  margin-right: -10px;
  background: none;
  border: 0;
  border-radius: var(--radius-md);
}
.drawer__list {
  flex: 1;
  overflow-y: auto;
  padding-inline: var(--space-5);
}
.drawer__empty {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: var(--space-4);
  padding: var(--space-5);
}
.drawer__foot {
  padding: var(--space-4) var(--space-5) var(--space-5);
  border-top: 1px solid var(--color-line);
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
}
.drawer__link {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-height: var(--tap);
}
</style>
