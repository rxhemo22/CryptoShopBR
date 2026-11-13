<script setup lang="ts">
withDefaults(
  defineProps<{
    tone?: "neutral" | "info" | "success" | "warning" | "danger" | "accent";
  }>(),
  { tone: "neutral" },
);
</script>

<template>
  <span class="badge" :class="`badge-${tone}`"><slot /></span>
</template>

<style scoped>
.badge {
  display: inline-flex;
  align-items: center;
  padding: 0.15rem 0.6rem;
  font-size: var(--text-xs);
  font-weight: 600;
  border-radius: var(--radius-full);
  white-space: nowrap;
}
.badge-neutral {
  background: var(--color-surface-2);
  color: var(--color-text);
}
.badge-info {
  background: var(--color-info-bg);
  color: var(--color-info);
}
.badge-success {
  background: var(--color-success-bg);
  color: var(--color-success);
}
.badge-warning {
  background: var(--color-warning-bg);
  color: var(--color-warning);
}
.badge-danger {
  background: var(--color-danger-bg);
  color: var(--color-danger);
}
.badge-accent {
  background: var(--color-accent);
  color: var(--color-text-inverse);
}
</style>
