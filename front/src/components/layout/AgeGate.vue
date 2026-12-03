<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, ref, watch } from 'vue'
import { catalog } from '@/data/catalogStore'

/**
 * Notice: A click-through 18+ dialog is a notice, not age verification.
 * This shop sells general goods only; if any age-restricted product is ever added,
 * the owner must obtain UK legal advice and implement real age verification first.
 */
const KEY = 'tca.age18.v1'

function isConfirmed(): boolean {
  try {
    return typeof localStorage !== 'undefined' && localStorage.getItem(KEY) === '1'
  } catch {
    return false
  }
}

const confirmed = ref(isConfirmed())
const denied = ref(false)
const visible = computed(() => catalog.settings.ageGateEnabled && !confirmed.value)

const dialogEl = ref<HTMLElement | null>(null)
const yesBtn = ref<HTMLButtonElement | null>(null)
const noBtn = ref<HTMLButtonElement | null>(null)
let previouslyFocused: HTMLElement | null = null

function confirmAge() {
  try {
    localStorage.setItem(KEY, '1')
  } catch {
    /* storage blocked */
  }
  denied.value = false
  confirmed.value = true
}

function denyAge() {
  denied.value = true
}

function onKeydown(e: KeyboardEvent) {
  if (!visible.value) return
  if (e.key === 'Escape') {
    // Do not dismiss the notice on Escape; keep focus inside the dialog.
    e.preventDefault()
    return
  }
  if (e.key !== 'Tab') return
  const focusables = [yesBtn.value, noBtn.value].filter(
    (el): el is HTMLButtonElement => el !== null && !el.disabled,
  )
  if (focusables.length === 0) return
  const first = focusables[0]
  const last = focusables[focusables.length - 1]
  const active = document.activeElement
  if (e.shiftKey) {
    if (active === first || !dialogEl.value?.contains(active)) {
      e.preventDefault()
      last?.focus()
    }
  } else {
    if (active === last || !dialogEl.value?.contains(active)) {
      e.preventDefault()
      first?.focus()
    }
  }
}

watch(
  visible,
  async (open) => {
    if (open) {
      previouslyFocused = document.activeElement as HTMLElement | null
      await nextTick()
      yesBtn.value?.focus()
    } else if (previouslyFocused && typeof previouslyFocused.focus === 'function') {
      previouslyFocused.focus()
      previouslyFocused = null
    }
  },
  { immediate: true },
)

onBeforeUnmount(() => {
  previouslyFocused = null
})
</script>

<template>
  <div
    v-if="visible"
    ref="dialogEl"
    class="age-overlay"
    role="dialog"
    aria-modal="true"
    aria-labelledby="age-title"
    aria-describedby="age-desc"
    @keydown="onKeydown"
  >
    <div class="age-modal">
      <div class="auth-badge" aria-hidden="true">
        <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">
          <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
          <path d="M9 12l2 2 4-4" />
        </svg>
      </div>
      <h2 id="age-title">18+ Notice</h2>
      <p id="age-desc" class="muted">This website is for adults. Are you 18 or over?</p>
      <p v-if="denied" class="error age-alert" role="alert">
        Sorry, you must be 18 or over to enter this website.
      </p>
      <div class="age-actions">
        <button ref="yesBtn" type="button" class="btn btn-age" @click="confirmAge">
          Yes, I am 18 or over
        </button>
        <button ref="noBtn" type="button" class="btn btn-age" @click="denyAge">
          No, I am under 18
        </button>
      </div>
    </div>
  </div>
</template>

<style scoped>
.age-overlay {
  position: fixed;
  inset: 0;
  z-index: 90;
  display: grid;
  place-items: center;
  padding: 20px;
  background: rgba(4, 10, 6, 0.9);
  -webkit-backdrop-filter: blur(12px);
  backdrop-filter: blur(12px);
}
.age-modal {
  width: min(460px, 100%);
  padding: clamp(24px, 4vw, 40px);
  text-align: center;
  background: var(--surface);
  color: var(--text);
  border: 1px solid var(--line-gold);
  border-radius: 24px;
  box-shadow: var(--shadow-2);
}
.age-modal h2 {
  font-size: clamp(1.7rem, 3.5vw, 2.2rem);
  margin-bottom: 10px;
}
.age-alert {
  margin-top: 12px;
}
.age-actions {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 12px;
  margin-top: 24px;
}
.btn-age {
  width: 100%;
  min-height: 48px;
  padding: 0 14px;
  background: var(--surface-2);
  border: 1px solid var(--line-gold);
  color: var(--text);
}
.btn-age:hover,
.btn-age:focus-visible {
  background: var(--gold);
  border-color: var(--gold);
  color: var(--on-gold);
}
@media (max-width: 440px) {
  .age-actions {
    grid-template-columns: 1fr;
  }
}
</style>
