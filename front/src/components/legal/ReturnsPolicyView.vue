<script setup lang="ts">
import { RouterLink } from "vue-router";
import PolicyPage from "@/components/legal/PolicyPage.vue";
import Ph from "@/components/legal/PolicyPlaceholder.vue";
import { storeInfo } from "@/config/storeInfo";
</script>

<template>
  <PolicyPage title="Returns and exchanges">
    <h2>Return window</h2>
    <p>
      You can request a return within <Ph text="number of days" /> of
      <Ph text="delivery date or order date" />.
    </p>

    <h2>Condition of items</h2>
    <p>
      <Ph
        text="required condition, for example unworn, with tags, in original packaging"
      />
    </p>

    <h2>How to request a return</h2>
    <p>
      If you have an account, open
      <RouterLink to="/account/orders">My orders</RouterLink>, choose the order
      and select Request a return. If you ordered as a guest, email
      {{ storeInfo.email }} with your order number and the email used at
      checkout.
    </p>

    <h2>Size exchanges</h2>
    <p>
      <Ph
        text="how size and product exchanges work, and what happens if the new size is out of stock"
      />
    </p>

    <h2>Return shipping</h2>
    <p><Ph text="who pays for return shipping and where to send items" /></p>

    <h2>Refunds</h2>
    <p>
      Refunds are made after we receive and check the returned items.
      <Ph
        text="refund method, for example in which cryptocurrency, to which address, and which exchange rate is used"
      />
      Cryptocurrency refunds depend on what our payment provider supports and
      may be completed manually. <Ph text="how long refunds take" />
    </p>

    <h2>Items we cannot take back</h2>
    <p><Ph text="non-returnable items, if any" /></p>

    <h2>Cancelling an order</h2>
    <p>
      You can ask us to cancel an order before it ships by emailing
      {{ storeInfo.email }}.
      <Ph text="how cancellation after payment is handled" />
    </p>

    <h2>Your legal rights</h2>
    <p>
      <Ph
        text="statement of statutory consumer rights for your jurisdiction, reviewed by a lawyer"
      />
    </p>
  </PolicyPage>
</template>
