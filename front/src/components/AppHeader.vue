<script setup lang="ts">
import { ref, watch, onMounted, onBeforeUnmount } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { catalog } from '@/data/catalogStore'

const route = useRoute()
const router = useRouter()
const input = ref<HTMLInputElement | null>(null)
const q = ref(typeof route.query.q === 'string' ? route.query.q : '')

watch(
  () => route.query.q,
  (v) => {
    q.value = typeof v === 'string' ? v : ''
  },
)

// Instant results on every keystroke (Doherty threshold)
function onInput() {
  const target = { path: '/', query: q.value ? { q: q.value } : {} }
  if (route.path === '/') router.replace(target)
  else router.push(target)
}

function clear() {
  q.value = ''
  onInput()
  input.value?.focus()
}

// Frequent action gets a shortcut: press "/" to search
function onKey(e: KeyboardEvent) {
  const t = e.target as HTMLElement | null
  const typing = !!t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable)
  if (e.key === '/' && !typing) {
    e.preventDefault()
    input.value?.focus()
  }
}
onMounted(() => window.addEventListener('keydown', onKey))
onBeforeUnmount(() => window.removeEventListener('keydown', onKey))
</script>

<template>
  <header class="site-header">
    <div class="container header-row">
     <RouterLink to="/" class="brand">
  <img src="/favicon.svg" alt="" width="30" height="30" class="brand-icon" />
  {{ catalog.settings.storeName }}
</RouterLink>
      <form class="search" role="search" @submit.prevent>
        <input
          ref="input"
          v-model="q"
          type="search"
          placeholder="Search products   ( / )"
          aria-label="Search products"
          autocomplete="off"
          @input="onInput"
        />
        <button v-if="q" type="button" class="clear" aria-label="Clear search" @click="clear">&times;</button>
      </form>
    </div>
  </header>
</template>
