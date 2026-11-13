<script setup lang="ts">
import { computed, ref, watch } from "vue";
import type { ProductImage } from "@/types/models";

const props = defineProps<{ images: ProductImage[]; name: string }>();

const active = ref(0);
watch(
  () => props.images,
  () => {
    active.value = 0;
  },
);

const current = computed(() => props.images[active.value]);
</script>

<template>
  <div class="gallery">
    <div class="main">
      <img
        v-if="current"
        :src="current.url"
        :alt="current.alt ?? name"
        class="main-img"
      />
      <div v-else class="no-image">No image</div>
    </div>

    <ul v-if="images.length > 1" class="thumbs">
      <li v-for="(img, i) in images" :key="img.url">
        <button
          type="button"
          class="thumb"
          :class="{ active: i === active }"
          :aria-label="`Show image ${i + 1}`"
          :aria-pressed="i === active"
          @click="active = i"
        >
          <img :src="img.url" alt="" />
        </button>
      </li>
    </ul>
  </div>
</template>

<style scoped>
.gallery {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
}
.main {
  aspect-ratio: 4 / 5;
  background: var(--color-surface);
  border-radius: var(--radius-md);
  overflow: hidden;
}
.main-img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}
.no-image {
  height: 100%;
  display: grid;
  place-items: center;
  color: var(--color-text-muted);
}
.thumbs {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: var(--space-3);
}
.thumb {
  display: block;
  width: 100%;
  aspect-ratio: 4 / 5;
  padding: 0;
  overflow: hidden;
  border: 2px solid transparent;
  border-radius: var(--radius-sm);
  background: var(--color-surface);
}
.thumb img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}
.thumb.active {
  border-color: var(--color-primary);
}
</style>
