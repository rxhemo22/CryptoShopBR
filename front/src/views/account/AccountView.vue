<script setup lang="ts">
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { errorMessage } from '@/api/client'
import { deleteMyAccount, exportMyData } from '@/data/accountApi'
import { auth, clearSession, isAdmin, logout } from '@/data/authStore'
import { pushToast } from '@/data/toast'

const router = useRouter()
const busy = ref(false)
const confirming = ref(false)
const password = ref('')
const error = ref('')

async function doLogout() {
  await logout()
  await router.push('/')
}

async function download() {
  busy.value = true
  try {
    const data = await exportMyData()
    const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }))
    const a = document.createElement('a')
    a.href = url
    a.download = 'my-data.json'
    a.click()
    URL.revokeObjectURL(url)
  } catch (e) {
    pushToast(errorMessage(e, 'Could not export your data.'), 'err')
  } finally {
    busy.value = false
  }
}

async function remove() {
  error.value = ''
  busy.value = true
  try {
    await deleteMyAccount(password.value)
    clearSession()
    pushToast('Your account was deleted.')
    await router.push('/')
  } catch (e) {
    error.value = errorMessage(e, 'Could not delete the account.')
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <section v-if="auth.user">
    <div class="panel-head">
      <h1>Your account</h1>
      <div class="row-actions">
        <RouterLink v-if="isAdmin" class="btn btn-ghost" to="/admin">Admin</RouterLink>
        <button class="btn btn-ghost" type="button" @click="doLogout">Log out</button>
      </div>
    </div>

    <div class="panel">
      <h2>Details</h2>
      <p>{{ auth.user.email }}</p>
      <p class="muted small">
        Marketing emails: {{ auth.user.marketingOptIn ? 'you asked for them' : 'not subscribed' }}
      </p>
    </div>

    <div class="panel">
      <h2>Your data</h2>
      <p class="muted">Download everything we hold about you, including your orders, as a file.</p>
      <button class="btn btn-ghost" type="button" :disabled="busy" @click="download">Download my data</button>
    </div>

    <div v-if="!isAdmin" class="panel">
      <h2>Delete my account</h2>
      <p class="muted">
        Your login and personal details are removed. Order records are kept without your name or address, because we
        must keep sales records for tax. You cannot delete the account while an order is unpaid or not yet shipped.
      </p>
      <button v-if="!confirming" class="btn btn-warn" type="button" @click="confirming = true">
        Delete my account
      </button>
      <form v-else novalidate @submit.prevent="remove">
        <div class="field">
          <label for="d-pw">Enter your password to confirm</label>
          <input id="d-pw" v-model="password" type="password" autocomplete="current-password" maxlength="200" />
        </div>
        <p v-if="error" class="error" role="alert">{{ error }}</p>
        <div class="row-actions">
          <button class="btn btn-warn" type="submit" :disabled="busy || !password">Permanently delete</button>
          <button class="btn btn-ghost" type="button" @click="confirming = false">Cancel</button>
        </div>
      </form>
    </div>
  </section>
</template>
