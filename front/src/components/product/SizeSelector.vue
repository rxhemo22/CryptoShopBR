<script setup lang="ts">
const model = defineModel<string>({ default: "" });

defineProps<{
  sizes: Array<{ value: string; available: boolean }>;
}>();
</script>

<template>
  <div class="sizes" role="group" aria-label="Size">
    <button
      v-for="s in sizes"
      :key="s.value"
      type="button"
      class="size"
      :class="{ active: model === s.value, unavailable: !s.available }"
      :disabled="!s.available"
      :aria-pressed="model === s.value"
      :title="s.available ? undefined : 'Out of stock'"
      @click="model = s.value"
    >
      {{ s.value }}
    </button>
  </div>
</template>

<style scoped>
.sizes {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-2);
}
.size {
  min-width: 52px;
  padding: 0.6rem 0.9rem;
  font-size: var(--text-sm);
  font-weight: 500;
  background: var(--color-bg);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  transition: border-color var(--transition-fast);
}
.size:hover:not(:disabled) {
  border-color: var(--color-primary);
}
.size.active {
  background: var(--color-primary);
  border-color: var(--color-primary);
  color: var(--color-text-inverse);
}
.size.unavailable {
  color: var(--color-text-muted);
  background: var(--color-surface);
  text-decoration: line-through;
  cursor: not-allowed;
}
</style>
