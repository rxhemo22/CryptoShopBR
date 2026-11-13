<script setup lang="ts">
import BaseButton from "@/components/ui/BaseButton.vue";
</script>

<template>
  <div class="view container not-found">
    <p class="code">404</p>
    <h1>Page not found</h1>
    <p class="text">
      The page you are looking for does not exist or has moved.
    </p>
    <div class="actions">
      <BaseButton to="/">Back to home</BaseButton>
      <BaseButton to="/products" variant="secondary"
        >Browse the shop</BaseButton
      >
    </div>
  </div>
</template>

<style scoped>
.not-found {
  text-align: center;
  padding-block: var(--space-9);
}
.code {
  font-size: var(--text-4xl);
  font-weight: 700;
  color: var(--color-accent);
}
.text {
  margin-top: var(--space-3);
  color: var(--color-text-muted);
}
.actions {
  margin-top: var(--space-6);
  display: flex;
  justify-content: center;
  gap: var(--space-3);
  flex-wrap: wrap;
}
</style>
