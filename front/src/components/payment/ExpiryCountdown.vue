<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from "vue";

const props = defineProps<{ expiresAt: string }>();
const emit = defineEmits<{ expired: [] }>();

const remaining = ref(0);
let timer: number | undefined;
let fired = false;

function compute(): number {
  const end = Date.parse(props.expiresAt);
  return Number.isNaN(end)
    ? -1
    : Math.max(0, Math.ceil((end - Date.now()) / 1000));
}

function tick(): void {
  remaining.value = compute();
  if (remaining.value === 0 && !fired) {
    fired = true;
    window.clearInterval(timer);
    emit("expired");
  }
}

function start(): void {
  window.clearInterval(timer);
  fired = false;
  tick();
  if (remaining.value > 0) timer = window.setInterval(tick, 1000);
}

onMounted(start);
watch(() => props.expiresAt, start);
onBeforeUnmount(() => window.clearInterval(timer));

const valid = computed(() => remaining.value >= 0);
const text = computed(() => {
  const m = Math.floor(remaining.value / 60);
  const s = remaining.value % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
});
</script>

<template>
  <p v-if="valid" class="cd">
    <span>Time left to pay</span>
    <strong
      role="timer"
      class="cd__time"
      :class="{ 'cd__time--low': remaining > 0 && remaining < 120 }"
      >{{ text }}</strong
    >
  </p>
</template>

<style scoped>
.cd {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: var(--space-4);
}
.cd__time {
  font-family: var(--font-display);
  font-size: var(--text-2xl);
  font-variant-numeric: tabular-nums;
}
.cd__time--low {
  color: var(--color-danger);
}
</style>
