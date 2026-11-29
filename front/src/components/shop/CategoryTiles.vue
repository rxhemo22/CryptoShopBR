<script setup lang="ts">
import { computed } from 'vue'
import { vReveal } from '@/composables/useReveal'
import { activeCategory, categories, coverFor } from '@/data/shopFilters'
import { safeImageSrc } from '@/utils/format'
import { scrollToShop } from '@/utils/scroll'

const tiles = computed(() =>
  [...categories.value]
    .sort((a, b) => b.count - a.count)
    .slice(0, 6)
    .map((c) => ({ ...c, image: safeImageSrc(coverFor(c.name)?.image ?? '') })),
)

function pick(name: string) {
  activeCategory.value = name
  scrollToShop()
}
</script>

<template>
  <section v-if="categories.length >= 2" class="tiles-section" aria-label="Categories">
    <div class="container">
      <div class="tiles">
        <button
          v-for="(t, i) in tiles"
          :key="t.name"
          v-reveal="i * 70"
          type="button"
          class="tile"
          @click="pick(t.name)"
        >
          <img v-if="t.image" :src="t.image" alt="" loading="lazy" />
          <span class="tile-shade" aria-hidden="true"></span>
          <span class="tile-label">
            <strong>{{ t.name }}</strong>
            <small>{{ t.count }} {{ t.count === 1 ? 'product' : 'products' }}</small>
          </span>
        </button>
      </div>
    </div>
  </section>
</template>
