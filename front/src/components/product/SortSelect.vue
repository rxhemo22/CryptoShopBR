<script setup lang="ts">
import BaseSelect from "@/components/ui/BaseSelect.vue";

const model = defineModel<string>({ default: "newest" });

const options = [
  { value: "newest", label: "Newest" },
  { value: "popular", label: "Featured" },
  { value: "price_asc", label: "Price: low to high" },
  { value: "price_desc", label: "Price: high to low" },
];
</script>

<template>
  <BaseSelect v-model="model" label="Sort by" :options="options" />
</template>
