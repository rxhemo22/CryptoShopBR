<script setup lang="ts">
import { storeToRefs } from "pinia";
import { useUiStore } from "@/stores/ui";

const uiStore = useUiStore();
const { toasts } = storeToRefs(uiStore);
</script>

<template>
  <Teleport to="body">
    <div class="toast-container" aria-live="polite">
      <TransitionGroup name="toast-slide">
        <div
          v-for="t in toasts"
          :key="t.id"
          class="toast"
          :class="`toast-${t.type}`"
          role="alert"
        >
          <strong class="toast-title">{{ t.title }}</strong>
          <p v-if="t.message" class="toast-message">{{ t.message }}</p>
          <button
            class="toast-close"
            type="button"
            aria-label="Dismiss"
            @click="uiStore.removeToast(t.id)"
          >
            ×
          </button>
        </div>
      </TransitionGroup>
    </div>
  </Teleport>
</template>

<style scoped>
.toast-container {
  position: fixed;
  bottom: var(--space-5);
  right: var(--space-5);
  left: var(--space-4);
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: var(--space-3);
  z-index: var(--z-toast);
  pointer-events: none;
}
.toast {
  position: relative;
  width: 100%;
  max-width: 24rem;
  display: flex;
  flex-direction: column;
  padding: 0.875rem 2.25rem 0.875rem 1rem;
  border-radius: var(--radius-md);
  border-left: 4px solid;
  box-shadow: var(--shadow-md);
  pointer-events: auto;
}
.toast-success {
  background: var(--color-success-bg);
  border-color: var(--color-success);
  color: var(--color-success);
}
.toast-error {
  background: var(--color-danger-bg);
  border-color: var(--color-danger);
  color: var(--color-danger);
}
.toast-warning {
  background: var(--color-warning-bg);
  border-color: var(--color-warning);
  color: var(--color-warning);
}
.toast-info {
  background: var(--color-info-bg);
  border-color: var(--color-info);
  color: var(--color-info);
}
.toast-title {
  font-weight: 600;
  font-size: var(--text-sm);
}
.toast-message {
  font-size: var(--text-xs);
  margin-top: var(--space-1);
  opacity: 0.9;
}
.toast-close {
  position: absolute;
  top: 0.4rem;
  right: 0.7rem;
  background: none;
  border: none;
  font-size: 1.25rem;
  line-height: 1;
  opacity: 0.5;
}
.toast-close:hover {
  opacity: 1;
}

.toast-slide-enter-active,
.toast-slide-leave-active {
  transition: all 0.3s ease;
}
.toast-slide-enter-from,
.toast-slide-leave-to {
  opacity: 0;
  transform: translateX(100%);
}
.toast-slide-move {
  transition: transform 0.3s;
}
</style>
