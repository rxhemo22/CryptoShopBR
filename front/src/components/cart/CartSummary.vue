<script setup lang="ts">
import BaseButton from "@/components/ui/BaseButton.vue";
import { formatMoney } from "@/utils/format";

defineProps<{ subtotalMinor: number; itemCount: number }>();
const emit = defineEmits<{ navigate: [] }>();
</script>

<template>
  <section class="summary" aria-label="Cart summary">
    <div class="summary__line">
      <span
        >Subtotal ({{ itemCount }}
        {{ itemCount === 1 ? "item" : "items" }})</span
      >
      <strong>{{ formatMoney(subtotalMinor) }}</strong>
    </div>
    <p class="summary__note">Shipping and taxes are confirmed at checkout.</p>
    <BaseButton
      :to="{ name: 'checkout' }"
      size="lg"
      block
      @click="emit('navigate')"
      >Go to checkout</BaseButton
    >
  </section>
</template>

<style scoped>
.summary {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
}
.summary__line {
  display: flex;
  justify-content: space-between;
  gap: var(--space-4);
  font-size: var(--text-lg);
}
.summary__note {
  font-size: var(--text-sm);
  color: var(--color-muted);
}
</style>
