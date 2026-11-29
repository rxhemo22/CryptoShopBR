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
      We store your cart and login in your browser because the shop needs it. With your permission we may also use
      optional cookies, for example analytics. You can say no and still use everything.
      <RouterLink to="/privacy">Privacy policy</RouterLink>
    </p>
    <div class="row-actions">
      <button class="btn btn-dark btn-sm" type="button" @click="choose('essential')">Essential only</button>
      <button class="btn btn-dark btn-sm" type="button" @click="choose('all')">Accept all</button>
    </div>
  </div>
</template>
