<script setup lang="ts">
import { computed } from 'vue'
import { catalog } from '@/data/catalogStore'
import NewsletterForm from '@/components/layout/NewsletterForm.vue'

const email = computed(() => (catalog.settings.contact.includes('@') ? catalog.settings.contact : ''))
const year = new Date().getFullYear()
</script>

<template>
  <footer class="site-footer">
    <div class="container">
      <div class="footer-grid">
        <div>
          <p class="footer-brand">{{ catalog.settings.storeName }}</p>
          <p v-if="email">
            <a :href="`mailto:${email}`">{{ email }}</a>
          </p>
          <p v-else>Contact details coming soon.</p>
        </div>

        <nav aria-label="Policies">
          <h3>Information</h3>
          <ul class="footer-links">
            <li><RouterLink to="/privacy">Privacy policy</RouterLink></li>
            <li><RouterLink to="/terms">Terms &amp; conditions</RouterLink></li>
            <li><RouterLink to="/shipping-returns">Shipping &amp; returns</RouterLink></li>
            <li><RouterLink to="/order">Track an order</RouterLink></li>
          </ul>
        </nav>

        <div>
          <h3>Newsletter</h3>
          <p>New products and offers, straight to your inbox.</p>
          <NewsletterForm />
        </div>
      </div>

      <p class="footer-bottom">&copy; {{ year }} {{ catalog.settings.storeName }}. All rights reserved.</p>
    </div>
  </footer>
</template>
