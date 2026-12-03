<script setup lang="ts">
import { ref } from 'vue'
import { errorMessage } from '@/api/client'
import AuthLayout from '@/components/layout/AuthLayout.vue'
import { forgotPassword } from '@/data/accountApi'

const email = ref('')
const state = ref<'form' | 'sending' | 'done'>('form')
const error = ref('')

async function submit() {
  error.value = ''
  state.value = 'sending'
  try {
    await forgotPassword(email.value.trim())
    state.value = 'done'
  } catch (e) {
    state.value = 'form'
    error.value = errorMessage(e)
  }
}
</script>

<template>
  <AuthLayout image="/login.webp">
    <div class="panel login">
      <h1>Forgot your password?</h1>
      <p v-if="state === 'done'" role="status">
        If that email has an account, we have sent a link to reset the password. It works for 1 hour.
      </p>
      <form v-else novalidate @submit.prevent="submit">
        <div class="field">
          <label for="f-email">Email</label>
          <input id="f-email" v-model="email" type="email" inputmode="email" autocomplete="email" maxlength="120" />
        </div>
        <p v-if="error" class="error" role="alert">{{ error }}</p>
        <button class="btn btn-gold btn-block" type="submit" :disabled="state === 'sending'">
          {{ state === 'sending' ? 'Sending…' : 'Send reset link' }}
        </button>
      </form>
      <div class="auth-links">
        <RouterLink class="muted small" to="/login">Back to log in</RouterLink>
      </div>
    </div>
  </AuthLayout>
</template>
