<script setup lang="ts">
import { RouterLink } from "vue-router";

const appName = import.meta.env.VITE_APP_NAME ?? "Your Store";
const year = new Date().getFullYear();

const columns = [
  {
    title: "Shop",
    links: [
      { label: "All products", to: "/products" },
      { label: "New arrivals", to: "/products?sort=newest" },
      { label: "Cart", to: "/cart" },
    ],
  },
  {
    title: "Help",
    links: [
      { label: "Contact", to: "/contact" },
      { label: "Shipping", to: "/shipping" },
      { label: "Returns", to: "/returns" },
    ],
  },
  {
    title: "Legal",
    links: [
      { label: "Privacy", to: "/privacy" },
      { label: "Terms", to: "/terms" },
    ],
  },
];
</script>

<template>
  <footer class="footer">
    <div class="container footer-grid">
      <div class="footer-brand">
        <p class="brand">{{ appName }}</p>
        <p class="tagline">Quality clothing, simple checkout.</p>
      </div>
      <div v-for="col in columns" :key="col.title" class="footer-col">
        <h2 class="col-title">{{ col.title }}</h2>
        <ul>
          <li v-for="l in col.links" :key="l.to">
            <RouterLink :to="l.to">{{ l.label }}</RouterLink>
          </li>
        </ul>
      </div>
    </div>
    <div class="container footer-bottom">
      <p>© {{ year }} {{ appName }}. All rights reserved.</p>
    </div>
  </footer>
</template>

<style scoped>
.footer {
  margin-top: var(--space-9);
  background: var(--color-surface);
  border-top: 1px solid var(--color-border);
  padding-top: var(--space-7);
}
.footer-grid {
  display: grid;
  gap: var(--space-6);
  grid-template-columns: repeat(2, 1fr);
}
.footer-brand {
  grid-column: 1 / -1;
}
.brand {
  font-weight: 700;
  font-size: var(--text-xl);
}
.tagline {
  color: var(--color-text-muted);
  font-size: var(--text-sm);
  margin-top: var(--space-2);
}
.col-title {
  font-size: var(--text-sm);
  text-transform: uppercase;
  letter-spacing: 0.06em;
  color: var(--color-text-muted);
  margin-bottom: var(--space-3);
}
.footer-col li {
  margin-bottom: var(--space-2);
  font-size: var(--text-sm);
}
.footer-col a:hover {
  text-decoration: underline;
}
.footer-bottom {
  margin-top: var(--space-7);
  padding-block: var(--space-5);
  border-top: 1px solid var(--color-border);
  font-size: var(--text-xs);
  color: var(--color-text-muted);
}
@media (min-width: 768px) {
  .footer-grid {
    grid-template-columns: 2fr 1fr 1fr 1fr;
  }
  .footer-brand {
    grid-column: auto;
  }
}
</style>
