<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { catalog, searchProducts } from '@/data/catalogStore'
import { cartCount } from '@/data/cartStore'
import { closeMenu, menuOpen, openMenu, toggleMenu } from '@/composables/useCommandMenu'
import { formatPrice, normalize } from '@/utils/format'
import { scrollToShop } from '@/utils/scroll'

interface Item {
  id: string
  label: string
  hint: string
  run: () => void
}

const router = useRouter()
const q = ref('')
const active = ref(0)
const input = ref<HTMLInputElement | null>(null)
let returnFocus: HTMLElement | null = null

function go(path: string) {
  closeMenu()
  void router.push(path)
}
function goShop() {
  closeMenu()
  if (router.currentRoute.value.path === '/') {
    scrollToShop()
    return
  }
  void router.push('/').then(() => setTimeout(scrollToShop, 450))
}

const pages = computed<Item[]>(() => [
  { id: 'home', label: 'Home', hint: 'Page', run: () => go('/') },
  { id: 'shop', label: 'Shop all products', hint: 'Page', run: goShop },
  { id: 'cart', label: cartCount.value ? `Cart (${cartCount.value})` : 'Cart', hint: 'Page', run: () => go('/cart') },
  { id: 'track', label: 'Track an order', hint: 'Page', run: () => go('/order') },
  { id: 'login', label: 'Login', hint: 'Page', run: () => go('/login') },
  { id: 'admin', label: 'Admin', hint: 'Page', run: () => go('/admin') },
])

const items = computed<Item[]>(() => {
  const term = normalize(q.value)
  const nav = pages.value.filter((p) => !term || normalize(p.label).includes(term))
  const products = term
    ? searchProducts(q.value)
        .slice(0, 6)
        .map<Item>((p) => ({
          id: `p-${p.id}`,
          label: p.name,
          hint: formatPrice(p.priceCents, catalog.settings.currency),
          run: () => go(`/product/${p.slug}`),
        }))
    : []
  return [...products, ...nav]
})

watch(q, () => {
  active.value = 0
})

watch(menuOpen, async (open) => {
  if (open) {
    returnFocus = document.activeElement as HTMLElement | null
    q.value = ''
    active.value = 0
    document.body.style.overflow = 'hidden'
    await nextTick()
    input.value?.focus()
  } else {
    document.body.style.overflow = ''
    returnFocus?.focus()
    returnFocus = null
  }
})

function onKeydown(e: KeyboardEvent) {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
    e.preventDefault()
    toggleMenu()
    return
  }
  const t = e.target as HTMLElement | null
  const typing = !!t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable)
  if (e.key === '/' && !typing && !menuOpen.value) {
    e.preventDefault()
    openMenu()
  }
}

function onInputKey(e: KeyboardEvent) {
  const n = items.value.length
  if (e.key === 'ArrowDown') {
    e.preventDefault()
    active.value = n ? (active.value + 1) % n : 0
  } else if (e.key === 'ArrowUp') {
    e.preventDefault()
    active.value = n ? (active.value - 1 + n) % n : 0
  } else if (e.key === 'Enter') {
    e.preventDefault()
    items.value[active.value]?.run()
  } else if (e.key === 'Escape') {
    e.preventDefault()
    closeMenu()
  } else if (e.key === 'Tab') {
    e.preventDefault() // keep focus inside the dialog
  }
}

onMounted(() => window.addEventListener('keydown', onKeydown))
onBeforeUnmount(() => {
  window.removeEventListener('keydown', onKeydown)
  document.body.style.overflow = ''
})
</script>

<template>
  <Teleport to="body">
    <Transition name="fade">
      <div v-if="menuOpen" class="cmd-overlay" @mousedown.self="closeMenu">
        <div class="cmd" role="dialog" aria-modal="true" aria-label="Search and commands">
          <input
            ref="input"
            v-model="q"
            class="cmd-input"
            type="text"
            role="combobox"
            aria-expanded="true"
            aria-controls="cmd-list"
            :aria-activedescendant="items[active] ? `cmd-${items[active].id}` : undefined"
            placeholder="Search products or jump to a page"
            autocomplete="off"
            spellcheck="false"
            @keydown="onInputKey"
          />
          <ul id="cmd-list" class="cmd-list" role="listbox">
            <li
              v-for="(it, i) in items"
              :id="`cmd-${it.id}`"
              :key="it.id"
              class="cmd-item"
              role="option"
              :aria-selected="i === active"
              @mousemove="active = i"
              @click="it.run()"
            >
              <span>{{ it.label }}</span>
              <span class="cmd-hint">{{ it.hint }}</span>
            </li>
            <li v-if="items.length === 0" class="cmd-empty">No results</li>
          </ul>
          <p class="cmd-foot muted small">
            <kbd>&uarr;</kbd><kbd>&darr;</kbd> move <kbd>Enter</kbd> open <kbd>Esc</kbd> close
          </p>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>
