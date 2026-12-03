<script setup lang="ts">
import { ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ApiError, errorMessage } from '@/api/client'
import AuthLayout from '@/components/layout/AuthLayout.vue'
import { resendVerification } from '@/data/accountApi'
import { isAdmin, login } from '@/data/authStore'
import { pushToast } from '@/data/toast'
import { safeRedirect } from '@/utils/safeRedirect'

const route = useRoute()
const router = useRouter()
const email = ref(typeof route.query.email === 'string' ? route.query.email : '')
const password = ref('')
const showPw = ref(false)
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
  <AuthLayout image="/login.webp">
    <form class="panel login" novalidate @submit.prevent="submit">
      <div class="auth-head">
        <div class="auth-badge" aria-hidden="true">
          <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">
            <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
            <circle cx="12" cy="7" r="4" />
          </svg>
        </div>
        <h1>Welcome Back</h1>
        <p>Log in to continue your journey</p>
      </div>

      <div class="field">
        <label for="l-email">Email</label>
        <div class="input-wrap">
          <span class="input-icon" aria-hidden="true">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
              <rect x="2" y="4" width="20" height="16" rx="2" />
              <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
            </svg>
          </span>
          <input id="l-email" v-model="email" type="email" inputmode="email" autocomplete="username" maxlength="120" placeholder="you@example.com" />
        </div>
      </div>

      <div class="field">
        <label for="l-pw">Password</label>
        <div class="input-wrap has-toggle">
          <span class="input-icon" aria-hidden="true">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
              <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
              <path d="M7 11V7a5 5 0 0 1 10 0v4" />
            </svg>
          </span>
          <input
            id="l-pw"
            v-model="password"
            :type="showPw ? 'text' : 'password'"
            autocomplete="current-password"
            maxlength="200"
            placeholder="Your password"
          />
          <button
            type="button"
            class="pw-toggle"
            :aria-label="showPw ? 'Hide password' : 'Show password'"
            @click="showPw = !showPw"
          >
            <svg v-if="!showPw" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z" />
              <circle cx="12" cy="12" r="3" />
            </svg>
            <svg v-else width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <path d="M9.88 9.88a3 3 0 1 0 4.24 4.24" />
              <path d="M10.73 5.08A10.43 10.43 0 0 1 12 5c7 0 10 7 10 7a13.16 13.16 0 0 1-1.67 2.68" />
              <path d="M6.61 6.61A13.526 13.526 0 0 0 2 12s3 7 10 7a9.74 9.74 0 0 0 5.39-1.61" />
              <line x1="2" y1="2" x2="22" y2="22" />
            </svg>
          </button>
        </div>
      </div>

      <p v-if="error" class="error" role="alert">{{ error }}</p>
      <div v-if="needsVerify" class="row-actions" style="margin-bottom: 14px">
        <RouterLink class="btn btn-ghost btn-sm" :to="{ path: '/verify-email', query: { email: email.trim() } }">
          Enter my code
        </RouterLink>
        <button class="btn btn-ghost btn-sm" type="button" @click="resend">Send a new email</button>
      </div>

      <button class="btn btn-gold btn-block" type="submit" :disabled="busy">
        <span>{{ busy ? 'Checking…' : 'Log in' }}</span>
        <svg v-if="!busy" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <path d="M5 12h14" />
          <path d="m12 5 7 7-7 7" />
        </svg>
      </button>

      <div class="auth-links">
        <RouterLink class="muted small" to="/forgot-password">Forgot your password?</RouterLink>
        <span class="muted small">New here? <RouterLink to="/register">Create an account</RouterLink></span>
      </div>
    </form>
  </AuthLayout>
</template>
