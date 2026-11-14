<script setup lang="ts">
defineProps<{
  title: string;
  subtitle?: string;
  error?: string | null;
}>();

const emit = defineEmits<{ (e: "submit"): void }>();
</script>

<template>
  <div class="view container auth">
    <div class="card">
      <h1 class="title">{{ title }}</h1>
      <p v-if="subtitle" class="subtitle">{{ subtitle }}</p>

      <form class="form" novalidate @submit.prevent="emit('submit')">
        <p v-if="error" class="form-error" role="alert">{{ error }}</p>
        <slot />
      </form>

      <p v-if="$slots.footer" class="foot"><slot name="footer" /></p>
    </div>
  </div>
</template>

<style scoped>
.auth {
  display: flex;
  justify-content: center;
}
.card {
  width: 100%;
  max-width: 440px;
  padding: var(--space-6);
  background: var(--color-bg);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-lg);
}
.title {
  font-size: var(--text-2xl);
}
.subtitle {
  margin-top: var(--space-2);
  color: var(--color-text-muted);
  font-size: var(--text-sm);
}
.form {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
  margin-top: var(--space-5);
}
.form-error {
  padding: var(--space-3) var(--space-4);
  background: var(--color-danger-bg);
  color: var(--color-danger);
  border-radius: var(--radius-md);
  font-size: var(--text-sm);
}
.foot {
  margin-top: var(--space-5);
  text-align: center;
  font-size: var(--text-sm);
  color: var(--color-text-muted);
}
.foot :slotted(a) {
  color: var(--color-text);
  font-weight: 600;
  text-decoration: underline;
  text-underline-offset: 3px;
}
@media (min-width: 768px) {
  .card {
    padding: var(--space-7);
  }
}
</style>
