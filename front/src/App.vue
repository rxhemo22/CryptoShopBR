<script setup lang="ts">
import { RouterView } from "vue-router";
import { storeToRefs } from "pinia";
import { useUiStore } from "@/stores/ui";
import AppHeader from "@/components/layout/AppHeader.vue";
import AppFooter from "@/components/layout/AppFooter.vue";
import ToastHost from "@/components/ui/ToastHost.vue";
import CartDrawer from '@/components/cart/CartDrawer.vue'

const uiStore = useUiStore();
const { isLoading, loadingMessage } = storeToRefs(uiStore);
</script>

<template>
  <a href="#main" class="skip-link">Skip to content</a>
  <div class="app-shell">
    <AppHeader />
    <main id="main" class="app-main">
      <RouterView />
    </main>
    <AppFooter />
  </div>

  <ToastHost />

  <Transition name="fade">
    <div
      v-if="isLoading"
      class="loading-overlay"
      role="status"
      aria-live="polite"
    >
      <div class="loading-spinner" />
      <p v-if="loadingMessage" class="loading-message">{{ loadingMessage }}</p>
    </div>
  </Transition>
</template>

<style>
.app-shell {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
}
.app-main {
  flex: 1;
}

.loading-overlay {
  position: fixed;
  inset: 0;
  background: rgba(255, 255, 255, 0.85);
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  z-index: var(--z-loading);
}
.loading-spinner {
  width: 40px;
  height: 40px;
  border: 3px solid var(--color-border);
  border-top-color: var(--color-primary);
  border-radius: 50%;
  animation: spin 0.8s linear infinite;
}
.loading-message {
  margin-top: var(--space-4);
  color: var(--color-text-muted);
  font-size: var(--text-sm);
}
@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}

.fade-enter-active,
.fade-leave-active {
  transition: opacity var(--transition-base);
}
.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}
</style>
