<script setup lang="ts">
import { onBeforeUnmount, onMounted, watch } from "vue";
import { RouterLink } from "vue-router";

const props = defineProps<{
  open: boolean;
  links: Array<{ label: string; to: string }>;
  appName: string;
}>();

const emit = defineEmits<{ (e: "close"): void }>();

function onKeydown(e: KeyboardEvent) {
  if (e.key === "Escape" && props.open) emit("close");
}

watch(
  () => props.open,
  (isOpen) => {
    document.body.style.overflow = isOpen ? "hidden" : "";
  },
);

onMounted(() => window.addEventListener("keydown", onKeydown));
onBeforeUnmount(() => {
  window.removeEventListener("keydown", onKeydown);
  document.body.style.overflow = "";
});
</script>

<template>
  <Teleport to="body">
    <Transition name="drawer">
      <div v-if="open" class="mobile-nav">
        <div class="backdrop" @click="emit('close')" />
        <aside class="panel" role="dialog" aria-modal="true" aria-label="Menu">
          <div class="panel-head">
            <span class="panel-brand">{{ appName }}</span>
            <button
              type="button"
              class="close"
              aria-label="Close menu"
              @click="emit('close')"
            >
              ×
            </button>
          </div>
          <nav class="panel-links">
            <RouterLink
              v-for="l in links"
              :key="l.to"
              :to="l.to"
              class="panel-link"
            >
              {{ l.label }}
            </RouterLink>
            <RouterLink to="/cart" class="panel-link">Cart</RouterLink>
            <RouterLink to="/account" class="panel-link">Account</RouterLink>
          </nav>
        </aside>
      </div>
    </Transition>
  </Teleport>
</template>

<style scoped>
.mobile-nav {
  position: fixed;
  inset: 0;
  z-index: var(--z-drawer);
}
.backdrop {
  position: absolute;
  inset: 0;
  background: rgba(0, 0, 0, 0.45);
}
.panel {
  position: absolute;
  top: 0;
  bottom: 0;
  left: 0;
  width: min(320px, 85vw);
  background: var(--color-bg);
  box-shadow: var(--shadow-lg);
  display: flex;
  flex-direction: column;
}
.panel-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: var(--space-4);
  border-bottom: 1px solid var(--color-border);
}
.panel-brand {
  font-weight: 700;
  font-size: var(--text-lg);
}
.close {
  background: none;
  border: none;
  font-size: 2rem;
  line-height: 1;
}
.panel-links {
  display: flex;
  flex-direction: column;
  padding: var(--space-3) var(--space-4);
}
.panel-link {
  padding: var(--space-3) 0;
  font-size: var(--text-lg);
  font-weight: 500;
  border-bottom: 1px solid var(--color-border);
}

.drawer-enter-active,
.drawer-leave-active {
  transition: opacity var(--transition-base);
}
.drawer-enter-active .panel,
.drawer-leave-active .panel {
  transition: transform var(--transition-base);
}
.drawer-enter-from,
.drawer-leave-to {
  opacity: 0;
}
.drawer-enter-from .panel,
.drawer-leave-to .panel {
  transform: translateX(-100%);
}
</style>
