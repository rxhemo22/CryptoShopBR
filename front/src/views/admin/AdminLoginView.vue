<script setup lang="ts">
import { ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { errorMessage } from '@/api/client'
import { loginAdmin } from '@/data/authStore'
import { safeRedirect } from '@/utils/safeRedirect'

const route = useRoute()
const router = useRouter()
const email = ref('')
const password = ref('')
const error = ref('')
const busy = ref(false)

async function submit() {
  if (busy.value) return
  error.value = ''
  busy.value = true
  try {
    await loginAdmin(email.value.trim(), password.value)
    // Only admin pages are valid destinations from here.
    const target = safeRedirect(route.query.redirect, '/admin')
    await router.replace(target.startsWith('/admin') ? target : '/admin')
  } catch (e) {
    error.value = errorMessage(e, 'Could not log in.')
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <form class="panel login" novalidate @submit.prevent="submit">
    <h1>Admin login</h1>
    <div class="field">
      <label for="a-email">Admin email</label>
      <input id="a-email" v-model="email" type="email" inputmode="email" autocomplete="username" maxlength="120" />
    </div>
    <div class="field">
      <label for="a-pw">Password</label>
      <input id="a-pw" v-model="password" type="password" autocomplete="current-password" maxlength="200" />
    </div>
    <p v-if="error" class="error" role="alert">{{ error }}</p>
    <button class="btn btn-gold" type="submit" :disabled="busy">{{ busy ? 'Checking…' : 'Log in' }}</button>
    <p class="muted small"><RouterLink to="/">Back to the shop</RouterLink></p>
  </form>
</template>
