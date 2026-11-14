<script setup lang="ts">
import BaseInput from "@/components/ui/BaseInput.vue";
import BaseSelect from "@/components/ui/BaseSelect.vue";
import type { SelectOption } from "@/types/ui";
import type { Address } from "@/types/models";

const props = defineProps<{
  modelValue: Address;
  countries: SelectOption[];
  errors: Record<string, string>;
  prefix: "shipping" | "billing";
  legend: string;
}>();
const emit = defineEmits<{ "update:modelValue": [value: Address] }>();

function set<K extends keyof Address>(key: K, value: Address[K]): void {
  emit("update:modelValue", { ...props.modelValue, [key]: value });
}
const err = (key: string): string | undefined =>
  props.errors[`${props.prefix}.${key}`];
const ac = (token: string): string => `${props.prefix} ${token}`;
</script>

<template>
  <fieldset class="group">
    <legend class="group__legend">{{ legend }}</legend>

    <BaseSelect
      :model-value="modelValue.country"
      label="Country"
      placeholder="Choose a country"
      required
      :options="countries"
      :autocomplete="ac('country')"
      :error="err('country')"
      @update:model-value="set('country', String($event))"
    />

    <div class="two">
      <BaseInput
        :model-value="modelValue.firstName"
        label="First name"
        required
        :autocomplete="ac('given-name')"
        :error="err('firstName')"
        @update:model-value="set('firstName', String($event))"
      />
      <BaseInput
        :model-value="modelValue.lastName"
        label="Last name"
        required
        :autocomplete="ac('family-name')"
        :error="err('lastName')"
        @update:model-value="set('lastName', String($event))"
      />
    </div>

    <BaseInput
      :model-value="modelValue.line1"
      label="Address"
      required
      :autocomplete="ac('address-line1')"
      :error="err('line1')"
      @update:model-value="set('line1', String($event))"
    />
    <BaseInput
      :model-value="modelValue.line2 ?? ''"
      label="Apartment, suite, etc."
      :autocomplete="ac('address-line2')"
      @update:model-value="set('line2', String($event))"
    />

    <div class="two">
      <BaseInput
        :model-value="modelValue.city"
        label="City"
        required
        :autocomplete="ac('address-level2')"
        :error="err('city')"
        @update:model-value="set('city', String($event))"
      />
      <BaseInput
        :model-value="modelValue.postalCode"
        label="Postal code"
        required
        :autocomplete="ac('postal-code')"
        :error="err('postalCode')"
        @update:model-value="set('postalCode', String($event))"
      />
    </div>

    <BaseInput
      :model-value="modelValue.state"
      label="State, province or region"
      :autocomplete="ac('address-level1')"
      :error="err('state')"
      @update:model-value="set('state', String($event))"
    />
    <BaseInput
      :model-value="modelValue.phone ?? ''"
      label="Phone"
      type="tel"
      inputmode="tel"
      :autocomplete="ac('tel')"
      hint="Only used by the courier if there is a delivery problem."
      :error="err('phone')"
      @update:model-value="set('phone', String($event))"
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
.two {
  display: grid;
  gap: var(--space-4);
}
@media (min-width: 600px) {
  .two {
    grid-template-columns: 1fr 1fr;
  }
}
</style>
