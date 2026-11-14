<script setup lang="ts">
import BaseInput from "@/components/ui/BaseInput.vue";

defineProps<{ email: string; error?: string }>();
const emit = defineEmits<{ "update:email": [value: string] }>();
</script>

<template>
  <fieldset class="group">
    <legend class="group__legend">Contact</legend>
    <BaseInput
      :model-value="email"
      label="Email"
      type="email"
      required
      autocomplete="email"
      inputmode="email"
      hint="We send your order confirmation and updates here."
      :error="error"
      @update:model-value="emit('update:email', String($event))"
    />
  </fieldset>
</template>

<style scoped>
.group {
  border: 0;
  padding: 0;
  display: grid;
  gap: var(--space-4);
}
.group__legend {
  font-family: var(--font-display);
  font-weight: 700;
  font-size: var(--text-xl);
  margin-bottom: var(--space-3);
}
</style>
