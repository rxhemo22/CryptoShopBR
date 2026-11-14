<script setup lang="ts">
defineProps<{ text: string }>();
</script>

<template>
  <mark class="ph">[REPLACE: {{ text }}]</mark>
</template>

<style scoped>
.ph {
  background: #fff1b8;
  color: #3b2f00;
  padding: 0 4px;
  border-radius: 3px;
}
</style>
