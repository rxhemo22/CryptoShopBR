<script setup lang="ts">
import { onMounted, watchEffect } from 'vue'
import AppHeader from '@/components/AppHeader.vue'
import { catalog, refresh } from '@/data/catalogStore'

onMounted(() => {
  void refresh()
})

watchEffect(() => {
  document.title = catalog.settings.storeName || 'Store'
})
</script>

<template>
  <a class="skip" href="#main">Skip to content</a>
  <AppHeader />
  <main id="main" class="container page">
    <RouterView v-slot="{ Component, route }">
      <Transition name="page" mode="out-in">
        <component :is="Component" :key="route.path" />
      </Transition>
    </RouterView>
  </main>
  <footer class="site-footer">
    <div class="container">
      <span>&copy; {{ new Date().getFullYear() }} {{ catalog.settings.storeName }}</span>
      <RouterLink to="/admin">Admin</RouterLink>
    </div>
  </footer>
</template>
