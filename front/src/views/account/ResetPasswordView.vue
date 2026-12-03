<script setup lang="ts">
import { ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { errorMessage } from '@/api/client'
import AuthLayout from '@/components/layout/AuthLayout.vue'
import { resetPassword } from '@/data/accountApi'
import { clearSession } from '@/data/authStore'

const route = useRoute()
const router = useRouter()
const token = typeof route.query.token === 'string' ? route.query.token : ''
const password = ref('')
const state = ref<'form' | 'saving' | 'done'>('form')
const error = ref('')

// Keep the one-time token out of the address bar and history.
if (token) void router.replace({ path: '/reset-password' })

async function submit() {
  error.value = ''
  if (password.value.length < 10) {
    error.value = 'Password must be at least 10 characters.'
    return
  }
  state.value = 'saving'
  try {
    await resetPassword(token, password.value)
    clearSession() // the server signed this account out everywhere
    state.value = 'done'
  } catch (e) {
    state.value = 'form'
    error.value = errorMessage(e, 'That link is invalid or has expired.')
  }
}
</script>

<template>
  <AuthLayout image="/login.webp">
    <div class="panel login">
      <h1>Choose a new password</h1>
      <template v-if="state === 'done'">
        <p role="status">Your password was changed. Please log in with the new one.</p>
        <RouterLink class="btn btn-gold btn-block" to="/login">Log in</RouterLink>
      </template>
      <p v-else-if="!token" class="error" role="alert">
        This page needs the link from your email. <RouterLink to="/forgot-password">Ask for a new link</RouterLink>.
      </p>
      <form v-else novalidate @submit.prevent="submit">
        <div class="field">
          <label for="n-pw">New password (at least 10 characters)</label>
          <input id="n-pw" v-model="password" type="password" autocomplete="new-password" maxlength="200" />
        </div>
        <p v-if="error" class="error" role="alert">{{ error }}</p>
        <button class="btn btn-gold btn-block" type="submit" :disabled="state === 'saving'">
          {{ state === 'saving' ? 'Saving…' : 'Change password' }}
        </button>
      </form>
    </div>
  </AuthLayout>
</template>
