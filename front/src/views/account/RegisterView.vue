<script setup lang="ts">
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { errorMessage } from '@/api/client'
import AuthLayout from '@/components/layout/AuthLayout.vue'
import { registerAccount } from '@/data/accountApi'

const router = useRouter()
const email = ref('')
const password = ref('')
const showPw = ref(false)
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
  <AuthLayout image="/register.webp">
    <form class="panel login" novalidate @submit.prevent="submit">
      <div class="auth-head">
        <div class="auth-badge" aria-hidden="true">
          <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">
            <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
            <circle cx="9" cy="7" r="4" />
            <line x1="19" y1="8" x2="19" y2="14" />
            <line x1="22" y1="11" x2="16" y2="11" />
          </svg>
        </div>
        <h1>Create Account</h1>
        <p>Join us for faster checkout and order history</p>
      </div>

      <div class="field">
        <label for="r-email">Email</label>
        <div class="input-wrap">
          <span class="input-icon" aria-hidden="true">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
              <rect x="2" y="4" width="20" height="16" rx="2" />
              <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
            </svg>
          </span>
          <input id="r-email" v-model="email" type="email" inputmode="email" autocomplete="email" maxlength="120" placeholder="you@example.com" />
        </div>
      </div>

      <div class="field">
        <label for="r-pw">Password (at least 10 characters)</label>
        <div class="input-wrap has-toggle">
          <span class="input-icon" aria-hidden="true">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
              <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
              <path d="M7 11V7a5 5 0 0 1 10 0v4" />
            </svg>
          </span>
          <input
            id="r-pw"
            v-model="password"
            :type="showPw ? 'text' : 'password'"
            autocomplete="new-password"
            maxlength="200"
            placeholder="At least 10 characters"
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

      <label class="check consent">
        <input v-model="marketing" type="checkbox" />
        <span>Send me news and offers by email. I can unsubscribe at any time.</span>
      </label>
      <p class="muted small" style="margin-bottom: 16px">
        By creating an account you agree to the <RouterLink to="/terms">terms</RouterLink>. See how we use your data in
        the <RouterLink to="/privacy">privacy policy</RouterLink>.
      </p>
      <p v-if="error" class="error" role="alert">{{ error }}</p>
      <button class="btn btn-gold btn-block" type="submit" :disabled="busy">
        <span>{{ busy ? 'Creating…' : 'Create account' }}</span>
        <svg v-if="!busy" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <path d="M5 12h14" />
          <path d="m12 5 7 7-7 7" />
        </svg>
      </button>

      <div class="auth-links">
        <span class="muted small">Already have an account? <RouterLink to="/login">Log in</RouterLink></span>
      </div>
    </form>
  </AuthLayout>
</template>
