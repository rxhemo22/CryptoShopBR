<script setup lang="ts">
import { RouterLink } from "vue-router";
import PolicyPage from "@/components/legal/PolicyPage.vue";
import Ph from "@/components/legal/PolicyPlaceholder.vue";
import { storeInfo } from "@/config/storeInfo";
</script>

<template>
  <PolicyPage title="Terms of service">
    <p>Last updated: <Ph text="date" /></p>

    <h2>About these terms</h2>
    <p>
      These terms apply to purchases from {{ storeInfo.tradingName }}, operated
      by {{ storeInfo.legalName }} ({{ storeInfo.registrationNumber }}). By
      placing an order you agree to them.
    </p>

    <h2>Orders</h2>
    <p>
      Your order is created when you reach the payment step. It is confirmed
      only after we receive and verify your payment. We may cancel an order that
      is not paid within the payment window.
    </p>

    <h2>Prices</h2>
    <p>
      Prices are shown in <Ph text="currency" />.
      <Ph
        text="whether prices include taxes and how shipping and taxes are added"
      />
      The final amount is calculated by our server and shown before you pay.
    </p>

    <h2>Paying with cryptocurrency</h2>
    <ul>
      <li>
        Pay the exact amount shown, in the currency and on the network shown.
        Different networks are not interchangeable and funds sent on the wrong
        network may be lost.
      </li>
      <li>You pay any network fees in addition to the amount due.</li>
      <li>
        Each payment request is valid for a limited time (<Ph
          text="payment window, in minutes"
        />). The time left is shown on the payment page.
      </li>
      <li>
        We treat a payment as complete only after our payment provider confirms
        it and the required network confirmations are reached.
      </li>
      <li>
        Underpayments, overpayments and late payments are handled as follows:
        <Ph text="your policy" />.
      </li>
      <li>
        Cryptocurrency transfers cannot be reversed by the sender. Refunds are
        described in our <RouterLink to="/returns">returns policy</RouterLink>.
      </li>
    </ul>

    <h2>Stock</h2>
    <p>
      We hold the items in your order for a limited time while you pay. If
      payment is not completed in time, the items are released and may sell out.
    </p>

    <h2>Delivery and returns</h2>
    <p>
      See our <RouterLink to="/shipping">shipping policy</RouterLink> and
      <RouterLink to="/returns">returns and exchanges policy</RouterLink>.
    </p>

    <h2>Liability</h2>
    <p>
      <Ph
        text="limitation of liability wording reviewed by a lawyer for your jurisdiction"
      />
    </p>

    <h2>Governing law</h2>
    <p><Ph text="governing law and courts" /></p>

    <h2>Contact</h2>
    <p>
      {{ storeInfo.email }}. See our
      <RouterLink to="/contact">contact page</RouterLink>.
    </p>
  </PolicyPage>
</template>
