<script setup lang="ts">
import { RouterLink } from "vue-router";
import PolicyPage from "@/components/legal/PolicyPage.vue";
import Ph from "@/components/legal/PolicyPlaceholder.vue";
</script>

<template>
  <PolicyPage title="Shipping">
    <h2>Where we deliver</h2>
    <p>
      We deliver to: <Ph text="list of countries or regions" />. The countries
      available are the ones you can choose at checkout.
    </p>

    <h2>Delivery options and costs</h2>
    <p>
      Delivery options and their costs are shown at checkout after you choose
      your country. The shipping cost is added to your total before you pay.
    </p>

    <h2>Processing time</h2>
    <p>
      We prepare orders within <Ph text="processing time" /> after payment is
      confirmed. We do not prepare orders before payment is confirmed.
    </p>

    <h2>Delivery times</h2>
    <p>
      <Ph text="estimated delivery times per option and what they depend on" />
    </p>

    <h2>Tracking</h2>
    <p>
      When your order ships, we add the tracking number to your order. You can
      see it on your order page or with
      <RouterLink to="/track-order">Track your order</RouterLink>.
    </p>

    <h2>Customs, duties and taxes</h2>
    <p>
      <Ph text="who pays import duties and taxes for international orders" />
    </p>

    <h2>Incorrect addresses</h2>
    <p>
      Check your address before you pay.
      <Ph
        text="what happens if a parcel is returned because of an incorrect address"
      />
    </p>

    <h2>Lost or damaged parcels</h2>
    <p><Ph text="your process, and how long customers have to report it" /></p>
  </PolicyPage>
</template>
