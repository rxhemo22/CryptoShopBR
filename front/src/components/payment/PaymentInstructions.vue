<script setup lang="ts">
import { ref } from "vue";
import type { PaymentInstructionsData } from "@/api/orders";
import BaseButton from "@/components/ui/BaseButton.vue";
import ExpiryCountdown from "./ExpiryCountdown.vue";

defineProps<{ instructions: PaymentInstructionsData; expiresAt?: string }>();
const emit = defineEmits<{ expired: [] }>();

const copied = ref("");
async function copy(label: string, value: string): Promise<void> {
  try {
    await navigator.clipboard.writeText(value);
    copied.value = `${label} copied.`;
  } catch {
    copied.value = `Could not copy automatically. Select the ${label.toLowerCase()} and copy it manually.`;
  }
  window.setTimeout(() => {
    copied.value = "";
  }, 4000);
}
</script>

<template>
  <section class="pi" aria-labelledby="pi-title">
    <h2 id="pi-title">Send your payment</h2>

    <p class="pi__warn" role="note">
      Send <strong>only {{ instructions.asset }}</strong> on the
      <strong>{{ instructions.network }}</strong> network. Funds sent in a
      different currency or on a different network may be lost and cannot be
      recovered by us.
    </p>

    <dl class="pi__list">
      <div>
        <dt>Amount</dt>
        <dd class="pi__value">
          <span class="pi__mono"
            >{{ instructions.amount }} {{ instructions.asset }}</span
          >
          <BaseButton
            variant="secondary"
            size="sm"
            @click="copy('Amount', instructions.amount)"
            >Copy amount</BaseButton
          >
        </dd>
      </div>
      <div>
        <dt>Network</dt>
        <dd class="pi__value">
          <strong>{{ instructions.network }}</strong>
        </dd>
      </div>
      <div>
        <dt>Address</dt>
        <dd class="pi__value">
          <span class="pi__mono pi__addr">{{ instructions.address }}</span>
          <BaseButton
            variant="secondary"
            size="sm"
            @click="copy('Address', instructions.address)"
            >Copy address</BaseButton
          >
        </dd>
      </div>
      <div v-if="instructions.memo">
        <dt>Memo or tag (required)</dt>
        <dd class="pi__value">
          <span class="pi__mono">{{ instructions.memo }}</span>
          <BaseButton
            variant="secondary"
            size="sm"
            @click="copy('Memo', instructions.memo)"
            >Copy memo</BaseButton
          >
        </dd>
      </div>
    </dl>

    <p class="pi__copied" role="status">{{ copied }}</p>

    <ExpiryCountdown
      v-if="expiresAt"
      :expires-at="expiresAt"
      @expired="emit('expired')"
    />

    <ul class="pi__tips">
      <li>
        Send the exact amount shown. Network fees are paid by you, on top of
        this amount.
      </li>
      <li>
        Keep this page open. It updates by itself when we see your payment.
      </li>
      <li>Do not send a second payment if it takes a while to confirm.</li>
    </ul>
  </section>
</template>

<style scoped>
.pi {
  display: grid;
  gap: var(--space-4);
  background: var(--color-surface);
  border: 1px solid var(--color-line);
  border-radius: var(--radius-lg);
  padding: var(--space-5);
}
.pi__warn {
  padding: var(--space-3) var(--space-4);
  background: var(--color-warning-soft);
  color: #5c3b00;
  border-radius: var(--radius-md);
}
.pi__list {
  display: grid;
  gap: var(--space-4);
}
.pi__list dt {
  font-size: var(--text-sm);
  color: var(--color-muted);
  font-weight: 600;
}
.pi__value {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-3);
  margin: 0;
}
.pi__mono {
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: var(--text-base);
}
.pi__addr {
  overflow-wrap: anywhere;
  word-break: break-all;
}
.pi__copied {
  min-height: 1.4em;
  font-size: var(--text-sm);
  color: var(--color-success);
}
.pi__tips {
  padding-left: var(--space-5);
  display: grid;
  gap: var(--space-1);
  font-size: var(--text-sm);
  color: var(--color-muted);
}
</style>
