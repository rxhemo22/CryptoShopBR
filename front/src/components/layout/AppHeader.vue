<script setup lang="ts">
import { ref, watch } from "vue";
import { RouterLink, useRoute } from "vue-router";
import { useCartStore } from "@/stores/cart";
import { useAuthStore } from "@/stores/auth";
import MobileNav from "./MobileNav.vue";

const appName = import.meta.env.VITE_APP_NAME ?? "Your Store";
const cart = useCartStore();
const auth = useAuthStore();
const route = useRoute();

const mobileOpen = ref(false);
watch(
  () => route.fullPath,
  () => {
    mobileOpen.value = false;
  },
);

const links = [
  { label: "Shop all", to: "/products" },
  { label: "New arrivals", to: "/products?sort=newest" },
];
</script>

<template>
  <header class="header">
    <div class="header-inner container">
      <button
        class="icon-btn menu-btn"
        type="button"
        aria-label="Open menu"
        @click="mobileOpen = true"
      >
        <svg
          width="22"
          height="22"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
        >
          <path d="M3 6h18M3 12h18M3 18h18" />
        </svg>
      </button>

      <RouterLink to="/" class="brand">{{ appName }}</RouterLink>

      <nav class="nav" aria-label="Main">
        <RouterLink v-for="l in links" :key="l.to" :to="l.to" class="nav-link">
          {{ l.label }}
        </RouterLink>
        <RouterLink v-if="auth.isAdmin" to="/admin" class="nav-link"
          >Admin</RouterLink
        >
      </nav>

      <div class="actions">
        <RouterLink
          :to="auth.isAuthenticated ? '/account' : '/auth/login'"
          class="icon-btn"
          :aria-label="auth.isAuthenticated ? 'My account' : 'Sign in'"
        >
          <svg
            width="22"
            height="22"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
          >
            <circle cx="12" cy="8" r="4" />
            <path d="M4 21c0-4 4-7 8-7s8 3 8 7" />
          </svg>
        </RouterLink>

        <RouterLink to="/cart" class="icon-btn" aria-label="Cart">
          <svg
            width="22"
            height="22"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
          >
            <path d="M6 7h12l-1 13H7L6 7z" />
            <path d="M9 7a3 3 0 016 0" />
          </svg>
          <span v-if="cart.itemCount > 0" class="cart-count">{{
            cart.itemCount
          }}</span>
        </RouterLink>
      </div>
    </div>

    <MobileNav
      :open="mobileOpen"
      :links="links"
      :app-name="appName"
      @close="mobileOpen = false"
    />
  </header>
</template>

<style scoped>
.header {
  position: sticky;
  top: 0;
  z-index: var(--z-header);
  background: var(--color-bg);
  border-bottom: 1px solid var(--color-border);
}
.header-inner {
  height: var(--header-height);
  display: flex;
  align-items: center;
  gap: var(--space-5);
}
.brand {
  font-weight: 700;
  font-size: var(--text-xl);
  letter-spacing: -0.02em;
}
.nav {
  display: none;
  gap: var(--space-5);
  margin-left: var(--space-5);
}
.nav-link {
  font-size: var(--text-sm);
  font-weight: 500;
  color: var(--color-text-muted);
  transition: color var(--transition-fast);
}
.nav-link:hover,
.nav-link.router-link-exact-active {
  color: var(--color-text);
}

.actions {
  margin-left: auto;
  display: flex;
  align-items: center;
  gap: var(--space-2);
}
.icon-btn {
  position: relative;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 40px;
  height: 40px;
  background: none;
  border: none;
  border-radius: var(--radius-full);
  transition: background var(--transition-fast);
}
.icon-btn:hover {
  background: var(--color-surface);
}
.cart-count {
  position: absolute;
  top: 2px;
  right: 0;
  min-width: 18px;
  height: 18px;
  padding-inline: 4px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-size: 11px;
  font-weight: 600;
  color: var(--color-text-inverse);
  background: var(--color-accent);
  border-radius: var(--radius-full);
}

.menu-btn {
  margin-left: calc(var(--space-2) * -1);
}

@media (min-width: 768px) {
  .nav {
    display: flex;
  }
  .menu-btn {
    display: none;
  }
}
</style>
