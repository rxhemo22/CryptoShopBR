<script setup lang="ts">
import { computed } from 'vue'
import { useRoute } from 'vue-router'

const route = useRoute()
const title = computed(() => String(route.meta.title ?? 'Page'))
</script>

<template>
  <section>
    <h1>{{ title }}</h1>
    <p class="muted">This page is coming in a later stage. [PLACEHOLDER]</p>
    <RouterLink to="/" class="btn btn-blue">Back to shop</RouterLink>
  </section>
</template>
