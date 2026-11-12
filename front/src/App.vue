<script setup lang="ts">
import { RouterView } from 'vue-router'
import { storeToRefs } from 'pinia'
import { useUiStore } from '@/stores/ui'
import type { Toast } from '@/stores/ui'

const uiStore = useUiStore()
const { isLoading, loadingMessage, toasts } = storeToRefs(uiStore)

function getToastClass(toast: Toast): string {
  const base = 'toast'
  const typeMap: Record<string, string> = {
    success: 'toast-success',
    error: 'toast-error',
    warning: 'toast-warning',
    info: 'toast-info',
  }
  return `${base} ${typeMap[toast.type] ?? 'toast-info'}`
}
</script>

<template>
  <RouterView />

  <!-- Global Loading Overlay -->
  <Transition name="fade">
    <div v-if="isLoading" class="loading-overlay" aria-live="polite" aria-label="Loading">
      <div class="loading-spinner" />
      <p v-if="loadingMessage" class="loading-message">{{ loadingMessage }}</p>
    </div>
  </Transition>

  <!-- Toast Notifications -->
  <Teleport to="body">
    <div class="toast-container" aria-live="polite">
      <TransitionGroup name="toast-slide">
        <div
          v-for="toast in toasts"
          :key="toast.id"
          :class="getToastClass(toast)"
          role="alert"
        >
          <strong class="toast-title">{{ toast.title }}</strong>
          <p v-if="toast.message" class="toast-message">{{ toast.message }}</p>
          <button
            class="toast-close"
            aria-label="Dismiss"
            @click="uiStore.removeToast(toast.id)"
          >
            ×
          </button>
        </div>
      </TransitionGroup>
    </div>
  </Teleport>
</template>

<style>
/* ── Reset & Base ─────────────────────────────────────────────── */
*, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }

body {
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen,
    Ubuntu, Cantarell, sans-serif;
  color: #111;
  background: #fff;
  line-height: 1.6;
}

a { color: inherit; text-decoration: none; }

/* ── Loading Overlay ──────────────────────────────────────────── */
.loading-overlay {
  position: fixed;
  inset: 0;
  background: rgba(255, 255, 255, 0.85);
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  z-index: 9999;
}

.loading-spinner {
  width: 40px;
  height: 40px;
  border: 3px solid #e5e7eb;
  border-top-color: #111;
  border-radius: 50%;
  animation: spin 0.8s linear infinite;
}

.loading-message {
  margin-top: 1rem;
  color: #6b7280;
  font-size: 0.875rem;
}

@keyframes spin { to { transform: rotate(360deg); } }

/* ── Toast Container ──────────────────────────────────────────── */
.toast-container {
  position: fixed;
  bottom: 1.5rem;
  right: 1.5rem;
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
  z-index: 9998;
  max-width: 24rem;
  width: 100%;
}

.toast {
  display: flex;
  flex-direction: column;
  padding: 0.875rem 1rem;
  border-radius: 0.5rem;
  box-shadow: 0 4px 12px rgba(0,0,0,0.15);
  position: relative;
  border-left: 4px solid;
}

.toast-success { background: #f0fdf4; border-color: #22c55e; color: #15803d; }
.toast-error   { background: #fef2f2; border-color: #ef4444; color: #b91c1c; }
.toast-warning { background: #fffbeb; border-color: #f59e0b; color: #b45309; }
.toast-info    { background: #eff6ff; border-color: #3b82f6; color: #1d4ed8; }

.toast-title { font-weight: 600; font-size: 0.9rem; }
.toast-message { font-size: 0.8rem; margin-top: 0.25rem; opacity: 0.85; }

.toast-close {
  position: absolute;
  top: 0.5rem;
  right: 0.75rem;
  background: none;
  border: none;
  cursor: pointer;
  font-size: 1.25rem;
  line-height: 1;
  opacity: 0.5;
}
.toast-close:hover { opacity: 1; }

/* ── Transitions ──────────────────────────────────────────────── */
.fade-enter-active, .fade-leave-active { transition: opacity 0.2s; }
.fade-enter-from, .fade-leave-to { opacity: 0; }

.toast-slide-enter-active, .toast-slide-leave-active { transition: all 0.3s ease; }
.toast-slide-enter-from { opacity: 0; transform: translateX(100%); }
.toast-slide-leave-to { opacity: 0; transform: translateX(100%); }
.toast-slide-move { transition: transform 0.3s; }
</style>
