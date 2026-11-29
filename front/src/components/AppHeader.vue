<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { catalog } from '@/data/catalogStore'
import { cartCount } from '@/data/cartStore'
import { activeCategory, categories } from '@/data/shopFilters'
import { openMenu } from '@/composables/useCommandMenu'
import { scrollToShop } from '@/utils/scroll'

const route = useRoute()
const router = useRouter()
const open = ref(false) // mobile menu
const mega = ref(false) // shop dropdown
const scrolled = ref(false)
const hidden = ref(false)
const shopWrap = ref<HTMLElement | null>(null)
const isMac = /Mac|iPhone|iPad/.test(navigator.userAgent)

const isHome = computed(() => route.path === '/')
const overHero = computed(() => isHome.value && !scrolled.value && !open.value && !mega.value)

let lastY = 0
let raf = 0
function onScroll() {
  if (raf) return
  raf = requestAnimationFrame(() => {
    raf = 0
    const y = window.scrollY
    scrolled.value = y > 40
    hidden.value = y > lastY && y > 240 && !open.value && !mega.value // down hides, up shows
    lastY = y
  })
}

let timer: ReturnType<typeof setTimeout> | undefined
function openMega() {
  clearTimeout(timer)
  mega.value = true
}
function closeMegaSoon() {
  clearTimeout(timer)
  timer = setTimeout(() => (mega.value = false), 160) // short delay so the pointer can cross the gap
}
function onEnter(e: PointerEvent) {
  if (e.pointerType === 'mouse') openMega()
}
function onLeave(e: PointerEvent) {
  if (e.pointerType === 'mouse') closeMegaSoon()
}

async function pick(name: string) {
  const wasHome = route.path === '/'
  activeCategory.value = name
  mega.value = false
  open.value = false
  if (!wasHome) await router.push('/')
  setTimeout(scrollToShop, wasHome ? 0 : 450) // wait for the page transition
}

function onKey(e: KeyboardEvent) {
  if (e.key === 'Escape') mega.value = false
}
function onPointerDown(e: PointerEvent) {
  if (mega.value && shopWrap.value && !shopWrap.value.contains(e.target as Node)) mega.value = false
}

watch(
  () => route.fullPath,
  () => {
    open.value = false
    mega.value = false
  },
)

onMounted(() => {
  window.addEventListener('scroll', onScroll, { passive: true })
  window.addEventListener('keydown', onKey)
  document.addEventListener('pointerdown', onPointerDown)
  onScroll()
})
onBeforeUnmount(() => {
  window.removeEventListener('scroll', onScroll)
  window.removeEventListener('keydown', onKey)
  document.removeEventListener('pointerdown', onPointerDown)
  cancelAnimationFrame(raf)
  clearTimeout(timer)
})
</script>

<template>
  <header class="site-header" :class="{ 'on-home': isHome, 'over-hero': overHero, 'is-hidden': hidden }">
    <div class="container header-row">
      <RouterLink to="/" class="brand">
        <img src="/favicon.svg" alt="" width="40" height="40" class="brand-icon" />
        <span>{{ catalog.settings.storeName }}</span>
      </RouterLink>

      <nav id="main-nav" class="nav" :class="{ open }" aria-label="Main">
        <RouterLink to="/" class="nav-link">Home</RouterLink>

        <div ref="shopWrap" class="nav-shop" @pointerenter="onEnter" @pointerleave="onLeave">
          <button type="button" class="nav-link" :aria-expanded="mega" aria-controls="mega" @click="mega = !mega">
            Shop
            <svg
              class="chev"
              width="14"
              height="14"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="2.4"
              stroke-linecap="round"
              stroke-linejoin="round"
              aria-hidden="true"
            >
              <path d="M6 9l6 6 6-6" />
            </svg>
          </button>
          <div id="mega" class="mega" :class="{ open: mega }">
            <button type="button" class="mega-item" @click="pick('')"><span>All products</span></button>
            <button v-for="c in categories" :key="c.name" type="button" class="mega-item" @click="pick(c.name)">
              <span>{{ c.name }}</span>
              <span class="muted">{{ c.count }}</span>
            </button>
          </div>
        </div>

        <RouterLink to="/login" class="nav-link">Login</RouterLink>
        <RouterLink to="/admin" class="nav-link nav-admin">Admin</RouterLink>
      </nav>

      <button type="button" class="cmd-trigger" aria-label="Search and commands" @click="openMenu">
        <svg
          width="20"
          height="20"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="1.8"
          stroke-linecap="round"
          aria-hidden="true"
        >
          <circle cx="11" cy="11" r="6.5" />
          <path d="M16 16l4.5 4.5" />
        </svg>
        <span>Search</span>
        <kbd>{{ isMac ? '⌘' : 'Ctrl' }} K</kbd>
      </button>

      <RouterLink to="/cart" class="cart-link" :aria-label="`Cart, ${cartCount} items`">
        <svg
          width="24"
          height="24"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="1.8"
          stroke-linecap="round"
          stroke-linejoin="round"
          aria-hidden="true"
        >
          <path d="M6 7h12l-1 13H7L6 7Z" />
          <path d="M9 7a3 3 0 0 1 6 0" />
        </svg>
        <span v-if="cartCount > 0" :key="cartCount" class="cart-count">{{ cartCount }}</span>
      </RouterLink>

      <button
        type="button"
        class="menu-toggle"
        :aria-expanded="open"
        aria-controls="main-nav"
        aria-label="Menu"
        @click="open = !open"
      >
        <svg
          width="22"
          height="22"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
          stroke-linecap="round"
          aria-hidden="true"
        >
          <path v-if="!open" d="M4 7h16M4 12h16M4 17h16" />
          <path v-else d="M6 6l12 12M18 6L6 18" />
        </svg>
      </button>
    </div>
  </header>
</template>
