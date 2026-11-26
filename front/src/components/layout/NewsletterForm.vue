<script setup lang="ts">
import { ref } from 'vue'

const email = ref('')
// Switched on in Stage 6, when the server can store subscribers.
const LIVE = false
</script>

<template>
  <form class="newsletter" @submit.prevent>
    <label class="sr-only" for="nl-email">Email address</label>
    <input id="nl-email" v-model="email" type="email" placeholder="Your email" autocomplete="email" :disabled="!LIVE" />
    <button class="btn btn-blue" type="submit" :disabled="!LIVE">Subscribe</button>
  </form>
  <p v-if="!LIVE" class="footer-note">Newsletter sign-up opens soon.</p>
</template>
