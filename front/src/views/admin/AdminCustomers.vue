<script setup lang="ts">
import { computed, onMounted, ref } from "vue";
import { adminListCustomers } from "@/api/admin";
import type { AdminCustomer } from "@/api/admin";
import { formatDate, formatPrice } from "@/utils/format";
import BaseBadge from "@/components/ui/BaseBadge.vue";
import BaseButton from "@/components/ui/BaseButton.vue";
import SkeletonBlock from "@/components/ui/SkeletonBlock.vue";

const customers = ref<AdminCustomer[]>([]);
const loading = ref(true);
const error = ref("");
const search = ref("");

async function load() {
  loading.value = true;
  error.value = "";
  try {
    customers.value = await adminListCustomers();
  } catch {
    error.value = "We could not load the customers. Please try again.";
  } finally {
    loading.value = false;
  }
}

const filtered = computed(() => {
  const q = search.value.trim().toLowerCase();
  return customers.value.filter(
    (c) =>
      !q ||
      c.email.toLowerCase().includes(q) ||
      `${c.firstName} ${c.lastName}`.toLowerCase().includes(q),
  );
});

onMounted(load);
</script>

<template>
  <div>
    <header class="adm-head">
      <div>
        <h1>Customers</h1>
        <p class="adm-sub">
          Registered customers. Guest buyers appear on their orders only.
        </p>
      </div>
    </header>

    <div v-if="loading" class="adm-skel" aria-busy="true">
      <SkeletonBlock
        v-for="n in 5"
        :key="n"
        height="48px"
        radius="var(--radius-md)"
      />
    </div>

    <div v-else-if="error" class="adm-state" role="alert">
      <p>{{ error }}</p>
      <BaseButton @click="load">Try again</BaseButton>
    </div>

    <template v-else>
      <div class="adm-toolbar">
        <input
          v-model="search"
          type="search"
          class="adm-input"
          placeholder="Search name or email"
          aria-label="Search customers"
        />
      </div>

      <div v-if="filtered.length === 0" class="adm-state">
        <p>No customers match.</p>
      </div>

      <div v-else class="adm-table-wrap">
        <table class="adm-table">
          <thead>
            <tr>
              <th>Customer</th>
              <th>Email status</th>
              <th>Joined</th>
              <th class="num">Orders</th>
              <th class="num">Total spent</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="c in filtered" :key="c.id">
              <td>
                <p class="adm-strong">{{ c.firstName }} {{ c.lastName }}</p>
                <p class="adm-muted">{{ c.email }}</p>
              </td>
              <td>
                <BaseBadge :tone="c.isEmailVerified ? 'success' : 'warning'">
                  {{ c.isEmailVerified ? "Verified" : "Not verified" }}
                </BaseBadge>
              </td>
              <td>{{ formatDate(c.createdAt) }}</td>
              <td class="num">{{ c.orderCount }}</td>
              <td class="num">{{ formatPrice(c.totalSpent) }}</td>
            </tr>
          </tbody>
        </table>
      </div>
      <p class="adm-count">
        {{ filtered.length }} of {{ customers.length }} customers
      </p>
    </template>
  </div>
</template>
