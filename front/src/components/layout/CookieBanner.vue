<script setup lang="ts">
import { onMounted, ref } from 'vue'

const KEY = 'cookie-consent'
const visible = ref(false)

onMounted(() => {
  try {
    visible.value = !localStorage.getItem(KEY)
  } catch {
    visible.value = true
  }
})

function choose(value: 'all' | 'essential') {
  try {
    localStorage.setItem(KEY, value)
  } catch {
    /* storage blocked: the banner just closes for this visit */
  }
  visible.value = false
}
</script>

<template>
  <div v-if="visible" class="cookie" role="dialog" aria-label="Cookie consent">
    <p>
      We use essential storage to keep your cart and login working. With your OK we may also use analytics to improve
      the shop.
      <RouterLink to="/privacy">Privacy policy</RouterLink>
    </p>
    <div class="row-actions">
      <button class="btn btn-ghost btn-sm" type="button" @click="choose('essential')">Essential only</button>
      <button class="btn btn-sm" type="button" @click="choose('all')">Accept all</button>
    </div>
  </div>
</template>
