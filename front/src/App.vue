<script setup lang="ts">
import { computed, onMounted, watchEffect } from 'vue'
import { useRoute } from 'vue-router'
import AppHeader from '@/components/AppHeader.vue'
import CommandMenu from '@/components/CommandMenu.vue'
import ToastHost from '@/components/ToastHost.vue'
import AnnouncementBar from '@/components/layout/AnnouncementBar.vue'
import AppFooter from '@/components/layout/AppFooter.vue'
import CookieBanner from '@/components/layout/CookieBanner.vue'
import { catalog, refresh } from '@/data/catalogStore'

const route = useRoute()
// The home page is full-width (hero); every other page sits in a centred container.
const isHome = computed(() => route.path === '/')

onMounted(() => {
  void refresh()
})

watchEffect(() => {
  const store = catalog.settings.storeName || 'Store'
  const page = route.meta.title
  document.title = typeof page === 'string' ? `${page} | ${store}` : store
})
</script>

<template>
  <a class="skip" href="#main">Skip to content</a>
  <AnnouncementBar />
  <AppHeader />
  <main id="main" :class="{ 'container page': !isHome }">
    <RouterView v-slot="{ Component, route: r }">
      <Transition name="page" mode="out-in">
        <component :is="Component" :key="r.path" />
      </Transition>
    </RouterView>
  </main>
  <AppFooter />
  <CookieBanner />
  <CommandMenu />
  <ToastHost />
</template>
