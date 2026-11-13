<script setup lang="ts">
import { useId } from "vue";

const model = defineModel<string | number>({ default: "" });

defineProps<{
  label?: string;
  type?: string;
  placeholder?: string;
  error?: string;
  hint?: string;
  autocomplete?: string;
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
    <input
      :id="id"
      v-model="model"
      class="input"
      :class="{ 'has-error': error }"
      :type="type ?? 'text'"
      :placeholder="placeholder"
      :autocomplete="autocomplete"
      :required="required"
      :disabled="disabled"
      :aria-invalid="!!error"
      :aria-describedby="error || hint ? `${id}-msg` : undefined"
    />
    <p v-if="error" :id="`${id}-msg`" class="msg msg-error">{{ error }}</p>
    <p v-else-if="hint" :id="`${id}-msg`" class="msg">{{ hint }}</p>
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
.input {
  width: 100%;
  padding: 0.65rem 0.8rem;
  background: var(--color-bg);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  transition:
    border-color var(--transition-fast),
    box-shadow var(--transition-fast);
}
.input:focus {
  outline: none;
  border-color: var(--color-primary);
  box-shadow: 0 0 0 3px rgba(17, 17, 17, 0.1);
}
.input.has-error {
  border-color: var(--color-danger);
}
.input:disabled {
  background: var(--color-surface);
  cursor: not-allowed;
}
.msg {
  font-size: var(--text-xs);
  color: var(--color-text-muted);
}
.msg-error {
  color: var(--color-danger);
}
</style>
