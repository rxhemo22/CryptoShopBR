<script setup lang="ts">
import { RouterLink } from "vue-router";
import PolicyPage from "@/components/legal/PolicyPage.vue";
import { hasRealEmail, storeInfo } from "@/config/storeInfo";
</script>

<template>
  <PolicyPage title="Contact">
    <p>
      Have a question about an order or a product? Email us and include your
      order number if you have one.
    </p>

    <h2>Email</h2>
    <p>
      <a v-if="hasRealEmail()" :href="`mailto:${storeInfo.email}`">{{
        storeInfo.email
      }}</a>
      <mark v-else class="ph">{{ storeInfo.email }}</mark>
    </p>

    <h2>Phone</h2>
    <p>{{ storeInfo.phone }}</p>

    <h2>Hours</h2>
    <p>{{ storeInfo.hours }}</p>

    <h2>Business details</h2>
    <p>
      {{ storeInfo.legalName }}<br />{{ storeInfo.address }}<br />Registration:
      {{ storeInfo.registrationNumber }}<br />Tax number:
      {{ storeInfo.taxNumber }}
    </p>

    <h2>Already ordered?</h2>
    <p>
      Check your order any time with
      <RouterLink to="/track-order">Track your order</RouterLink>.
    </p>
  </PolicyPage>
</template>

<style scoped>
.ph {
  background: #fff1b8;
  color: #3b2f00;
  padding: 0 4px;
  border-radius: 3px;
}
</style>
