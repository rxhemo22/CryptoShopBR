<script setup lang="ts">
import { useId } from "vue";
import type { ShippingMethodOption } from "@/api/checkout";
import { formatMoney } from "@/utils/format";

defineProps<{
  methods: ShippingMethodOption[];
  modelValue: string;
  hasCountry: boolean;
  loading: boolean;
  loadFailed: boolean;
  error?: string;
}>();
const emit = defineEmits<{ "update:modelValue": [value: string] }>();
const name = useId();
</script>

<template>
  <fieldset class="group">
    <legend class="group__legend">Delivery</legend>

    <p v-if="!hasCountry" class="note">
      Choose a country to see delivery options.
    </p>
    <p v-else-if="loading" class="note" role="status">
      Loading delivery options&hellip;
    </p>
    <p v-else-if="loadFailed" class="note note--error" role="alert">
      We could not load delivery options. Check your connection and choose your
      country again.
    </p>
    <p v-else-if="methods.length === 0" class="note" role="status">
      We do not deliver to this country yet.
    </p>

    <template v-else>
      <label
        v-for="m in methods"
        :key="m.id"
        class="option"
        :class="{ 'option--on': modelValue === m.id }"
      >
        <input
          type="radio"
          :name="name"
          :value="m.id"
          :checked="modelValue === m.id"
          @change="emit('update:modelValue', m.id)"
        />
        <span class="option__text">
          <strong>{{ m.label }}</strong>
          <span v-if="m.estimate" class="option__sub">{{ m.estimate }}</span>
          <span v-if="m.description" class="option__sub">{{
            m.description
          }}</span>
        </span>
        <span class="option__price">{{ formatMoney(m.priceMinor) }}</span>
      </label>
    </template>

    <p v-if="error" class="note note--error" role="alert">{{ error }}</p>
  </fieldset>
</template>

<style scoped>
.group {
  border: 0;
  padding: 0;
  display: grid;
  gap: var(--space-3);
}
.group__legend {
  font-family: var(--font-display);
  font-weight: 700;
  font-size: var(--text-xl);
  margin-bottom: var(--space-3);
}
.note {
  color: var(--color-muted);
}
.note--error {
  color: var(--color-danger);
  font-weight: 500;
}
.option {
  display: grid;
  grid-template-columns: auto 1fr auto;
  gap: var(--space-3);
  align-items: center;
  min-height: var(--tap);
  padding: var(--space-3) var(--space-4);
  background: var(--color-surface);
  border: 1px solid var(--color-line);
  border-radius: var(--radius-md);
  cursor: pointer;
}
.option--on {
  border-color: var(--color-accent);
  box-shadow: inset 0 0 0 1px var(--color-accent);
}
.option input {
  width: 20px;
  height: 20px;
  accent-color: var(--color-accent);
}
.option__text {
  display: flex;
  flex-direction: column;
}
.option__sub {
  font-size: var(--text-sm);
  color: var(--color-muted);
}
.option__price {
  font-weight: 600;
}
</style>
