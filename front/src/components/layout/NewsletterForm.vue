<script setup lang="ts">
import { ref } from 'vue'
import { api, errorMessage } from '@/api/client'

const email = ref('')
const agree = ref(false)
const state = ref<'idle' | 'sending' | 'done'>('idle')
const error = ref('')

async function submit() {
  error.value = ''
  if (!agree.value) {
    error.value = 'Please tick the box to agree.'
    return
  }
  state.value = 'sending'
  try {
    await api('POST', '/newsletter', { email: email.value, consent: true })
    state.value = 'done'
  } catch (e) {
    state.value = 'idle'
    error.value = errorMessage(e)
  }
}
</script>

<template>
  <p v-if="state === 'done'" role="status">Thank you, you are on the list. Every email includes an unsubscribe link.</p>
  <form v-else novalidate @submit.prevent="submit">
    <div class="newsletter">
      <label class="sr-only" for="nl-email">Email address</label>
      <input id="nl-email" v-model="email" type="email" placeholder="Your email" autocomplete="email" />
      <button class="btn btn-gold" type="submit" :disabled="state === 'sending'">
        {{ state === 'sending' ? 'Sending…' : 'Subscribe' }}
      </button>
    </div>
    <label class="check consent">
      <input v-model="agree" type="checkbox" />
      <span>
        I agree to receive marketing emails and can unsubscribe at any time.
        <RouterLink to="/privacy">Privacy policy</RouterLink>
      </span>
    </label>
    <p v-if="error" class="error" role="alert">{{ error }}</p>
  </form>
</template>
