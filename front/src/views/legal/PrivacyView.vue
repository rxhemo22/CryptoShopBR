<script setup lang="ts">
import LegalPage from './LegalPage.vue'
</script>

<template>
  <LegalPage title="Privacy policy" updated="26 November 2026">
    <h2>1. Who we are</h2>
    <p>
      This shop is run by <span class="ph">[Company or trading name]</span>,
      <span class="ph">[registered address]</span> (company number <span class="ph">[number, if any]</span>). We are the
      controller of your personal data. Contact us at <span class="ph">[privacy email]</span>.
    </p>

    <h2>2. What we collect, and why</h2>
    <div class="table-wrap">
      <table>
        <thead>
          <tr>
            <th>Data</th>
            <th>Why we use it</th>
            <th>Legal basis</th>
            <th>How long we keep it</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>Name, email, phone, delivery address, order notes</td>
            <td>To take, pay for, deliver and support your order</td>
            <td>Contract</td>
            <td><span class="ph">[6 years]</span> after the order (tax records)</td>
          </tr>
          <tr>
            <td>What you ordered, the amount and the payment reference</td>
            <td>To keep accounts and handle refunds</td>
            <td>Legal obligation</td>
            <td><span class="ph">[6 years]</span></td>
          </tr>
          <tr>
            <td>Email address for our newsletter</td>
            <td>To send news and offers you asked for</td>
            <td>Consent</td>
            <td>Until you unsubscribe</td>
          </tr>
          <tr>
            <td>Server logs: IP address, browser, pages requested</td>
            <td>Security and fixing faults</td>
            <td>Legitimate interests</td>
            <td><span class="ph">[30 days]</span></td>
          </tr>
          <tr>
            <td>Your cart and choices, stored in your browser</td>
            <td>So the shop works</td>
            <td>Strictly necessary</td>
            <td>Until you clear your browser data</td>
          </tr>
        </tbody>
      </table>
    </div>
    <p>We do not store card numbers. Card and crypto payments are handled by our payment provider.</p>

    <h2>3. Who we share it with</h2>
    <p>
      Only the companies that help us run the shop: hosting (Render), our database (MongoDB Atlas),
      <span class="ph">[email provider]</span>, <span class="ph">[payment provider]</span> and
      <span class="ph">[delivery companies]</span>. We do not sell your data. Some of these providers may process data
      outside the UK under approved safeguards <span class="ph">[confirm with each provider]</span>.
    </p>

    <h2>4. Your rights</h2>
    <p>
      You can ask to see your data, correct it, have it erased, restrict or object to its use, or receive a copy. You
      can withdraw consent at any time. Email <span class="ph">[privacy email]</span> and we will reply within one
      month. Some order records must be kept by law; when you ask us to erase your data we remove your personal details
      and keep only the amounts.
    </p>
    <p>
      If you are unhappy, you can complain to the Information Commissioner's Office at ico.org.uk or on 0303 123 1113.
    </p>

    <h2>5. Cookies and browser storage</h2>
    <p>
      We store your cart, your cookie choice and (for the shop owner) a login session in your browser. These are needed
      for the shop to work. We only use optional cookies, such as analytics, if you accept them in the banner. At the
      moment we use none.
    </p>

    <h2>6. Marketing emails</h2>
    <p>
      We only email you offers if you ticked the box. Every email has a one-click unsubscribe link, and unsubscribing
      takes effect straight away.
    </p>

    <h2>7. Security and children</h2>
    <p>
      Data travels over HTTPS and is stored with access controls. The shop is not aimed at children under 13 and we do
      not knowingly collect their data.
    </p>

    <h2>8. Changes</h2>
    <p>We will update this page when things change and show the date at the top.</p>
  </LegalPage>
</template>
