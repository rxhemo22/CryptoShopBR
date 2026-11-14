<script setup lang="ts">
import PolicyPage from "@/components/legal/PolicyPage.vue";
import Ph from "@/components/legal/PolicyPlaceholder.vue";
import { storeInfo } from "@/config/storeInfo";
</script>

<template>
  <PolicyPage title="Privacy policy">
    <p>Last updated: <Ph text="date" /></p>

    <h2>Who we are</h2>
    <p>
      This store is run by {{ storeInfo.legalName }}, {{ storeInfo.address }}.
      Contact: {{ storeInfo.email }}.
    </p>

    <h2>What we collect</h2>
    <ul>
      <li>
        Your email address, so we can identify your order and contact you about
        it.
      </li>
      <li>
        Your name, shipping address and, if you provide it, phone number, so we
        can deliver your order.
      </li>
      <li>Billing details, if different from your shipping address.</li>
      <li>
        Your order details and payment references from our payment provider,
        such as a payment ID, the network, the amount and the transaction
        reference.
      </li>
      <li>Account details, if you create an account.</li>
    </ul>

    <h2>What we never collect</h2>
    <p>
      We will never ask for your wallet's private key, seed phrase or wallet
      password. Do not share them with anyone claiming to be us.
    </p>

    <h2>Why we use your data</h2>
    <p>
      <Ph
        text="purposes of processing and the legal basis for each, as required in your jurisdiction"
      />
    </p>

    <h2>Who we share it with</h2>
    <p>
      We share data only as needed to run the store with: our payment provider
      (<Ph text="provider name" />), our email provider (<Ph
        text="provider name"
      />), delivery carriers (<Ph text="carriers" />) and our hosting providers
      (<Ph text="providers" />). <Ph text="any other recipients" />
    </p>

    <h2>Blockchain transactions</h2>
    <p>
      Cryptocurrency transactions are recorded on public blockchains. They are
      visible to others and permanent, so we cannot delete or change them.
    </p>

    <h2>How long we keep data</h2>
    <p>
      <Ph
        text="retention periods for orders, accounts and payment records, including legal record-keeping requirements"
      />
    </p>

    <h2>Your rights</h2>
    <p>
      <Ph
        text="rights available to your customers in your jurisdiction and how to exercise them, including how to complain to the regulator"
      />
      To make a request, email {{ storeInfo.email }}.
    </p>

    <h2>Cookies and browser storage</h2>
    <p>
      We save your cart in your browser's local storage so it is still there
      when you return.
      <Ph
        text="describe any cookies, analytics or other tracking you actually use, or state that you use none"
      />
    </p>

    <h2>Changes</h2>
    <p>
      We will update this page if our practices change and show the date above.
    </p>
  </PolicyPage>
</template>
