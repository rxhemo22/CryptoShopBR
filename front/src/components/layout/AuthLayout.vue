<script setup lang="ts">
import { ref } from 'vue'
import { catalog } from '@/data/catalogStore'

defineProps<{ image?: string }>()
const failed = ref(false)
</script>

<template>
  <section class="auth">
    <div class="auth-media" aria-hidden="true">
      <img v-if="image && !failed" :src="image" alt="" @error="failed = true" />
      <div v-if="!image || failed" class="auth-brand-panel">
        <div class="auth-brand-mark">
          <img src="/favicon.svg" alt="" width="72" height="72" />
          <p class="auth-brand-name">{{ catalog.settings.storeName || 'TCA Store' }}</p>
        </div>
      </div>
      <div class="auth-media-shade"></div>
    </div>
    <div class="auth-main">
      <div class="auth-card">
        <slot />
      </div>
    </div>
  </section>
</template>

<style scoped>
.auth {
  color-scheme: dark;
  --bg: var(--navy);
  --surface: var(--navy-2);
  --surface-2: var(--navy-3);
  --text: var(--cream);
  --muted: var(--cream-muted);
  --line: rgba(242, 247, 242, 0.14);
  --line-gold: rgba(56, 201, 88, 0.38);
  --gold-hi: var(--gold-light);
  --danger-text: #ff8f87;
  --ok: #38c958;
  display: grid;
  grid-template-columns: minmax(0, 1.15fr) minmax(0, 1fr);
  min-height: calc(100svh - 73px);
  width: 100%;
  background:
    radial-gradient(60% 70% at 85% 20%, rgba(56, 201, 88, 0.16), transparent 70%),
    radial-gradient(50% 60% at 20% 85%, rgba(32, 140, 56, 0.14), transparent 70%),
    var(--navy);
  color: var(--text);
}

.auth-media {
  position: relative;
  min-height: calc(100svh - 73px);
  overflow: hidden;
  background:
    radial-gradient(65% 65% at 45% 45%, rgba(56, 201, 88, 0.2), transparent 70%),
    linear-gradient(135deg, var(--surface-2), var(--bg));
}

.auth-media > img {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: center;
}

.auth-brand-panel {
  position: absolute;
  inset: 0;
  display: grid;
  place-items: center;
  padding: 32px;
}

.auth-brand-mark {
  display: grid;
  justify-items: center;
  gap: 16px;
  text-align: center;
}

.auth-brand-name {
  margin: 0;
  font-family: var(--font-display);
  font-size: clamp(2rem, 4vw, 3.2rem);
  font-weight: 700;
  letter-spacing: 0.04em;
  color: var(--text);
}

.auth-media-shade {
  position: absolute;
  inset: 0;
  background: linear-gradient(90deg, rgba(7, 17, 11, 0.08) 0%, rgba(7, 17, 11, 0.32) 78%, var(--navy) 100%);
  pointer-events: none;
}

.auth-main {
  display: flex;
  align-items: center;
  justify-content: center;
  padding: clamp(28px, 4vw, 56px) clamp(20px, 4vw, 56px);
}

.auth-card {
  width: 100%;
  max-width: 540px;
  padding: clamp(28px, 4vw, 48px);
  background: rgba(13, 28, 19, 0.88);
  -webkit-backdrop-filter: blur(16px);
  backdrop-filter: blur(16px);
  border: 1px solid var(--line-gold);
  border-radius: 24px;
  box-shadow: 0 24px 64px rgba(0, 0, 0, 0.55), 0 0 0 1px rgba(56, 201, 88, 0.08);
}

.auth-card :deep(.login),
.auth-card :deep(form.panel) {
  width: 100%;
  max-width: none;
  margin: 0;
  padding: 0;
  border: 0;
  background: transparent;
  box-shadow: none;
}

@media (max-width: 900px) {
  .auth {
    grid-template-columns: 1fr;
    min-height: calc(100svh - 73px);
  }

  .auth-media {
    min-height: 0;
    height: clamp(200px, 32vh, 320px);
  }

  .auth-media-shade {
    background: linear-gradient(180deg, rgba(7, 17, 11, 0.05) 35%, var(--navy) 100%);
  }

  .auth-main {
    align-items: flex-start;
    padding: 0 16px 40px;
    margin-top: -36px;
    position: relative;
    z-index: 2;
  }

  .auth-card {
    max-width: 100%;
    padding: 26px 20px;
    border-radius: 20px;
  }
}
</style>
