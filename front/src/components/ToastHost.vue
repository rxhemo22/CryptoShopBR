<script setup lang="ts">
import { dismissToast, toasts, type Toast } from '@/data/toast'

function act(t: Toast) {
  t.action?.run()
  dismissToast(t.id)
}
</script>

<template>
  <div class="toasts" role="region" aria-label="Notifications" aria-live="polite">
    <TransitionGroup name="toast">
      <div v-for="t in toasts" :key="t.id" class="toast" :class="{ err: t.kind === 'err' }">
        <span>{{ t.text }}</span>
        <button v-if="t.action" type="button" class="toast-action" @click="act(t)">{{ t.action.label }}</button>
        <button type="button" class="toast-close" aria-label="Dismiss" @click="dismissToast(t.id)">&times;</button>
      </div>
    </TransitionGroup>
  </div>
</template>
