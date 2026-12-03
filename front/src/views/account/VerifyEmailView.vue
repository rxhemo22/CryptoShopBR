<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { errorMessage } from '@/api/client'
import AuthLayout from '@/components/layout/AuthLayout.vue'
import { resendVerification, verifyWithCode, verifyWithToken } from '@/data/accountApi'
import { pushToast } from '@/data/toast'

const route = useRoute()
const router = useRouter()
const email = ref(typeof route.query.email === 'string' ? route.query.email : '')
const code = ref('')
const state = ref<'form' | 'checking' | 'done'>('form')
const error = ref('')
const sent = route.query.sent === '1'
const token = typeof route.query.token === 'string' ? route.query.token : ''

onMounted(async () => {
  if (!token) return
  state.value = 'checking'
  // Remove the one-time token from the address bar and history straight away.
  void router.replace({ path: '/verify-email', query: email.value ? { email: email.value } : {} })
  try {
    await verifyWithToken(token)
    state.value = 'done'
  } catch (e) {
    state.value = 'form'
    error.value = errorMessage(e, 'That link is invalid or has expired.')
  }
})

async function submitCode() {
  error.value = ''
  state.value = 'checking'
  try {
    await verifyWithCode(email.value.trim(), code.value.trim())
    state.value = 'done'
  } catch (e) {
    state.value = 'form'
    error.value = errorMessage(e, 'That code is invalid or has expired.')
  }
}

async function resend() {
  try {
    await resendVerification(email.value.trim())
    pushToast('If that account needs it, a new email is on its way.')
  } catch (e) {
    pushToast(errorMessage(e), 'err')
  }
}
</script>

<template>
  <AuthLayout image="/register.webp">
    <div class="panel login">
      <h1>Confirm your email</h1>

      <p v-if="state === 'checking'" class="muted" aria-live="polite">Checking&hellip;</p>

      <template v-else-if="state === 'done'">
        <p role="status">Your email is confirmed. You can log in now.</p>
        <RouterLink class="btn btn-gold btn-block" :to="{ path: '/login', query: email ? { email } : {} }">Log in</RouterLink>
      </template>

      <form v-else novalidate @submit.prevent="submitCode">
        <p v-if="sent" class="muted" role="status">
          If this email can be used, we have sent you a link and a 6-digit code. Open the link, or type the code below.
        </p>
        <div class="field">
          <label for="v-email">Email</label>
          <input id="v-email" v-model="email" type="email" inputmode="email" autocomplete="email" maxlength="120" />
        </div>
        <div class="field">
          <label for="v-code">6-digit code</label>
          <input
            id="v-code"
            v-model="code"
            type="text"
            inputmode="numeric"
            autocomplete="one-time-code"
            pattern="[0-9]*"
            maxlength="6"
          />
        </div>
        <p v-if="error" class="error" role="alert">{{ error }}</p>
        <div class="row-actions">
          <button class="btn btn-gold" type="submit" :disabled="code.length !== 6 || !email">Confirm</button>
          <button class="btn btn-ghost" type="button" :disabled="!email" @click="resend">Send a new email</button>
        </div>
      </form>
    </div>
  </AuthLayout>
</template>
