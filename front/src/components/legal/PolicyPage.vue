<script setup lang="ts">
defineProps<{ title: string }>();
const isDev = import.meta.env.DEV;
</script>

<template>
  <div class="container page policy">
    <h1>{{ title }}</h1>
    <p v-if="isDev" class="draft" role="note">
      Draft template (shown in development only). Replace every highlighted
      [REPLACE: ...] item and have this page reviewed by a lawyer before launch.
      This is not legal advice.
    </p>
    <slot />
  </div>
</template>

<style scoped>
.policy {
  max-width: 760px;
}
.draft {
  margin-top: var(--space-4);
  padding: var(--space-3) var(--space-4);
  background: var(--color-warning-soft);
  color: #5c3b00;
  border-radius: var(--radius-md);
}
.policy :deep(h2) {
  margin-top: var(--space-6);
  font-size: var(--text-xl);
}
.policy :deep(p),
.policy :deep(ul) {
  margin-top: var(--space-3);
}
.policy :deep(ul) {
  padding-left: var(--space-5);
  display: grid;
  gap: var(--space-2);
}
.policy :deep(a) {
  text-decoration: underline;
}
</style>
