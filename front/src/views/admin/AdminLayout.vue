<script setup lang="ts">
import { RouterLink, RouterView } from "vue-router";
import "@/styles/admin.css";

const links = [
  { label: "Dashboard", to: "/admin", exact: true },
  { label: "Products", to: "/admin/products", exact: false },
  { label: "Inventory", to: "/admin/inventory", exact: false },
  { label: "Orders", to: "/admin/orders", exact: false },
  { label: "Payments", to: "/admin/payments", exact: false },
  { label: "Returns", to: "/admin/returns", exact: false },
  { label: "Customers", to: "/admin/customers", exact: false },
  { label: "Settings", to: "/admin/settings", exact: false },
];
</script>

<template>
  <div class="view container adm">
    <aside class="adm-side">
      <p class="adm-side-title">Admin</p>
      <nav class="adm-nav" aria-label="Admin">
        <RouterLink
          v-for="l in links"
          :key="l.to"
          :to="l.to"
          :active-class="l.exact ? undefined : 'is-active'"
          exact-active-class="is-active"
        >
          {{ l.label }}
        </RouterLink>
      </nav>
      <RouterLink to="/" class="adm-back">← Back to store</RouterLink>
    </aside>

    <section class="adm-main">
      <RouterView />
    </section>
  </div>
</template>
