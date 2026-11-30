<script setup lang="ts">
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { errorMessage } from '@/api/client'
import { registerAccount } from '@/data/accountApi'

const router = useRouter()
const email = ref('')
const password = ref('')
const marketing = ref(false) // never pre-ticked: marketing consent must be a clear, separate choice
const error = ref('')
const busy = ref(false)

async function submit() {
  if (busy.value) return
  error.value = ''
  if (password.value.length < 10) {
    error.value = 'Password must be at least 10 characters.'
    return
  }
  busy.value = true
  try {
    await registerAccount(email.value.trim(), password.value, marketing.value)
    await router.push({ path: '/verify-email', query: { email: email.value.trim(), sent: '1' } })
  } catch (e) {
    error.value = errorMessage(e, 'Could not create the account.')
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <form class="panel login" novalidate @submit.prevent="submit">
    <h1>Create account</h1>
    <div class="field">
      <label for="r-email">Email</label>
      <input id="r-email" v-model="email" type="email" inputmode="email" autocomplete="email" maxlength="120" />
    </div>
    <div class="field">
      <label for="r-pw">Password (at least 10 characters)</label>
      <input id="r-pw" v-model="password" type="password" autocomplete="new-password" maxlength="200" />
    </div>
    <label class="check consent">
      <input v-model="marketing" type="checkbox" />
      <span>Send me news and offers by email. I can unsubscribe at any time.</span>
    </label>
    <p class="muted small">
      By creating an account you agree to the <RouterLink to="/terms">terms</RouterLink>. See how we use your data in
      the <RouterLink to="/privacy">privacy policy</RouterLink>.
    </p>
    <p v-if="error" class="error" role="alert">{{ error }}</p>
    <button class="btn btn-gold" type="submit" :disabled="busy">{{ busy ? 'Creating…' : 'Create account' }}</button>
    <p class="muted small">Already have an account? <RouterLink to="/login">Log in</RouterLink></p>
  </form>
</template>
