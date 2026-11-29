<script setup lang="ts">
import { ref } from 'vue'
import { errorMessage } from '@/api/client'
import { uploadImage } from '@/data/catalogStore'
import { pushToast } from '@/data/toast'
import { safeImageSrc } from '@/utils/format'

defineProps<{ label: string; id: string }>()
const model = defineModel<string>({ default: '' })
const busy = ref(false)

async function onFile(e: Event) {
  const input = e.target as HTMLInputElement
  const file = input.files?.[0]
  if (!file) return
  busy.value = true
  try {
    model.value = await uploadImage(file)
  } catch (err) {
    pushToast(errorMessage(err, 'Could not upload that image.'), 'err')
  } finally {
    busy.value = false
    input.value = ''
  }
}
</script>

<template>
  <div class="field">
    <label :for="id">{{ label }}</label>
    <input :id="id" type="file" accept="image/*" :disabled="busy" @change="onFile" />
    <p v-if="busy" class="muted small" aria-live="polite">Uploading&hellip;</p>
    <div v-if="safeImageSrc(model)" class="img-row">
      <img :src="safeImageSrc(model)" class="preview" alt="" />
      <button type="button" class="btn btn-ghost btn-sm" @click="model = ''">Remove image</button>
    </div>
  </div>
</template>
