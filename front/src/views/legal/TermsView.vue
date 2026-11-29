<script setup lang="ts">
import LegalPage from './LegalPage.vue'
</script>

<template>
  <LegalPage title="Terms and conditions" updated="26 November 2026">
    <h2>1. About these terms</h2>
    <p>
      These terms apply to every order you place with <span class="ph">[Company or trading name]</span> (<span
        class="ph"
        >[registered address]</span
      >, <span class="ph">[email]</span>). By placing an order you agree to them.
    </p>

    <h2>2. Orders and our contract</h2>
    <p>
      When you place an order we send an order number. The contract starts when your payment is confirmed. We hold your
      items for 24 hours while you pay and then release them. We may refuse or cancel an order, for example if a price
      was shown wrongly or an item is out of stock, and we will refund anything you paid.
    </p>

    <h2>3. Prices and payment</h2>
    <p>
      Prices are in <span class="ph">[GBP]</span> and include <span class="ph">[VAT, if registered]</span>. Delivery is
      added at checkout. We take payment by <span class="ph">[payment methods]</span>.
    </p>

    <h2>4. Delivery</h2>
    <p>See our <RouterLink to="/shipping-returns">shipping and returns</RouterLink> page.</p>

    <h2>5. Your right to cancel</h2>
    <p>
      You may cancel within 14 days of receiving your goods, as explained on our
      <RouterLink to="/shipping-returns">shipping and returns</RouterLink> page. You can cancel an unpaid order at any
      time from its order page.
    </p>

    <h2>6. Faulty goods</h2>
    <p>
      Your legal rights under the Consumer Rights Act 2015 are not affected. If something is faulty, tell us and we will
      repair, replace or refund it as the law requires.
    </p>

    <h2>7. Our responsibility</h2>
    <p>
      We are responsible for losses that are a foreseeable result of us breaking these terms. We do not limit liability
      for death or personal injury caused by negligence, for fraud, or for anything the law does not allow us to limit.
    </p>

    <h2>8. Law and disputes</h2>
    <p>
      These terms are governed by the law of <span class="ph">[England and Wales]</span>. Contact us first about any
      problem; we will try to resolve it quickly.
    </p>
  </LegalPage>
</template>
