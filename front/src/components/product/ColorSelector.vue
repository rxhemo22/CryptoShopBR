<script setup lang="ts">
const model = defineModel<string>({ default: "" });

defineProps<{
  colors: Array<{ name: string; hex: string; available: boolean }>;
}>();
</script>

<template>
  <div class="colors" role="group" aria-label="Color">
    <button
      v-for="c in colors"
      :key="c.name"
      type="button"
      class="color"
      :class="{ active: model === c.name, unavailable: !c.available }"
      :aria-label="c.available ? c.name : `${c.name} (sold out)`"
      :aria-pressed="model === c.name"
      :title="c.available ? c.name : `${c.name} (sold out)`"
      @click="model = c.name"
    >
      <span class="dot" :style="{ background: c.hex }" />
    </button>
  </div>
</template>

<style scoped>
.colors {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-3);
}
.color {
  width: 38px;
  height: 38px;
  padding: 3px;
  background: none;
  border: 2px solid transparent;
  border-radius: 50%;
}
.color.active {
  border-color: var(--color-primary);
}
.dot {
  display: block;
  width: 100%;
  height: 100%;
  border-radius: 50%;
  border: 1px solid var(--color-border);
}
.color.unavailable .dot {
  opacity: 0.35;
}
</style>
