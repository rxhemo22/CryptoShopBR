<script setup lang="ts">
import { ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ApiError, errorMessage } from '@/api/client'
import { resendVerification } from '@/data/accountApi'
import { isAdmin, login } from '@/data/authStore'
import { pushToast } from '@/data/toast'
import { safeRedirect } from '@/utils/safeRedirect'

const route = useRoute()
const router = useRouter()
const email = ref(typeof route.query.email === 'string' ? route.query.email : '')
const password = ref('')
const error = ref('')
const needsVerify = ref(false)
const busy = ref(false)

async function submit() {
  if (busy.value) return
  error.value = ''
  needsVerify.value = false
  busy.value = true
  try {
    await login(email.value.trim(), password.value)
    await router.replace(safeRedirect(route.query.redirect, isAdmin.value ? '/admin' : '/account'))
  } catch (e) {
    needsVerify.value = e instanceof ApiError && e.status === 403
    error.value = errorMessage(e, 'Could not log in.')
  } finally {
    busy.value = false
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
  <form class="panel login" novalidate @submit.prevent="submit">
    <h1>Log in</h1>
    <div class="field">
      <label for="l-email">Email</label>
      <input id="l-email" v-model="email" type="email" inputmode="email" autocomplete="username" maxlength="120" />
    </div>
    <div class="field">
      <label for="l-pw">Password</label>
      <input id="l-pw" v-model="password" type="password" autocomplete="current-password" maxlength="200" />
    </div>
    <p v-if="error" class="error" role="alert">{{ error }}</p>
    <div v-if="needsVerify" class="row-actions">
      <RouterLink class="btn btn-ghost btn-sm" :to="{ path: '/verify-email', query: { email: email.trim() } }">
        Enter my code
      </RouterLink>
      <button class="btn btn-ghost btn-sm" type="button" @click="resend">Send a new email</button>
    </div>
    <button class="btn btn-gold" type="submit" :disabled="busy">{{ busy ? 'Checking…' : 'Log in' }}</button>
    <p class="muted small"><RouterLink to="/forgot-password">Forgot your password?</RouterLink></p>
    <p class="muted small">New here? <RouterLink to="/register">Create an account</RouterLink></p>
  </form>
</template>
