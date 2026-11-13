<script setup lang="ts">
import { useId } from "vue";

const model = defineModel<string>({ default: "" });

defineProps<{
  label?: string;
  options: Array<{ value: string; label: string }>;
  placeholder?: string;
  error?: string;
  required?: boolean;
  disabled?: boolean;
}>();

const id = useId();
</script>

<template>
  <div class="field">
    <label v-if="label" :for="id" class="label">
      {{ label }}<span v-if="required" class="req" aria-hidden="true"> *</span>
    </label>
    <select
      :id="id"
      v-model="model"
      class="select"
      :class="{ 'has-error': error }"
      :required="required"
      :disabled="disabled"
      :aria-invalid="!!error"
    >
      <option v-if="placeholder" value="" disabled>{{ placeholder }}</option>
      <option v-for="o in options" :key="o.value" :value="o.value">
        {{ o.label }}
      </option>
    </select>
    <p v-if="error" class="msg-error">{{ error }}</p>
  </div>
</template>

<style scoped>
.field {
  display: flex;
  flex-direction: column;
  gap: var(--space-1);
}
.label {
  font-size: var(--text-sm);
  font-weight: 500;
}
.req {
  color: var(--color-danger);
}
.select {
  width: 100%;
  padding: 0.65rem 0.8rem;
  background: var(--color-bg);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
}
.select:focus {
  outline: none;
  border-color: var(--color-primary);
  box-shadow: 0 0 0 3px rgba(17, 17, 17, 0.1);
}
.select.has-error {
  border-color: var(--color-danger);
}
.msg-error {
  font-size: var(--text-xs);
  color: var(--color-danger);
}
</style>
