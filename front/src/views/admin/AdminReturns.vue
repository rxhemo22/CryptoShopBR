<script setup lang="ts">
import { computed, onMounted, ref } from "vue";
import { RouterLink } from "vue-router";
import {
  adminListOrders,
  adminListReturns,
  adminUpdateReturn,
} from "@/api/admin";
import type { AdminOrder, AdminReturn } from "@/api/admin";
import { useUiStore } from "@/stores/ui";
import type { ReturnItem, ReturnStatus } from "@/types/models";
import { formatDate, formatPrice } from "@/utils/format";
import { RETURN_LABELS, returnTone } from "@/utils/tone";
import BaseBadge from "@/components/ui/BaseBadge.vue";
import BaseButton from "@/components/ui/BaseButton.vue";
import BaseInput from "@/components/ui/BaseInput.vue";
import BaseModal from "@/components/ui/BaseModal.vue";
import SkeletonBlock from "@/components/ui/SkeletonBlock.vue";

const ui = useUiStore();

const returns = ref<AdminReturn[]>([]);
const orders = ref<AdminOrder[]>([]);
const loading = ref(true);
const error = ref("");
const status = ref("");

const selected = ref<AdminReturn | null>(null);
const note = ref("");
const refund = ref("");
const formError = ref("");
const saving = ref(false);
const modalOpen = computed({
  get: () => !!selected.value,
  set: (value: boolean) => {
    if (!value) selected.value = null;
  },
});

async function load() {
  loading.value = true;
  error.value = "";
  try {
    const [r, o] = await Promise.all([
      adminListReturns(),
      adminListOrders().catch(() => []),
    ]);
    returns.value = r;
    orders.value = o;
  } catch {
    error.value = "We could not load the returns. Please try again.";
  } finally {
    loading.value = false;
  }
}

const filtered = computed(() =>
  returns.value.filter((r) => !status.value || r.status === status.value),
);

function orderFor(r: AdminReturn): AdminOrder | undefined {
  return orders.value.find((o) => o.id === r.orderId);
}

function itemName(r: AdminReturn, item: ReturnItem): string {
  return (
    orderFor(r)?.items.find((i) => i.id === item.orderItemId)?.name ?? "Item"
  );
}

function suggestedRefund(r: AdminReturn): number {
  const order = orderFor(r);
  if (!order) return 0;
  return r.items.reduce((sum, item) => {
    const line = order.items.find((i) => i.id === item.orderItemId);
    return sum + (line ? line.price * item.quantity : 0);
  }, 0);
}

function review(r: AdminReturn) {
  selected.value = r;
  note.value = r.adminNote ?? "";
  refund.value = ((r.refundAmount ?? suggestedRefund(r)) / 100).toFixed(2);
  formError.value = "";
}

async function decide(next: ReturnStatus) {
  const target = selected.value;
  if (!target) return;
  formError.value = "";

  let refundCents: number | undefined;
  if (next === "completed") {
    const n = Number(refund.value);
    if (refund.value.trim() === "" || !Number.isFinite(n) || n < 0) {
      formError.value = "Enter the refund amount, for example 29.00.";
      return;
    }
    refundCents = Math.round(n * 100);
  }

  saving.value = true;
  try {
    const updated = await adminUpdateReturn(target.id, {
      status: next,
      refundAmount: refundCents,
      adminNote: note.value.trim() || undefined,
    });
    const index = returns.value.findIndex((r) => r.id === updated.id);
    if (index !== -1) returns.value[index] = updated;
    selected.value = null;
    ui.toastSuccess("Return updated", RETURN_LABELS[updated.status]);
  } catch (err) {
    formError.value =
      err instanceof Error ? err.message : "We could not update the return.";
  } finally {
    saving.value = false;
  }
}

onMounted(load);
</script>

<template>
  <div>
    <header class="adm-head">
      <div>
        <h1>Returns</h1>
        <p class="adm-sub">
          Review return requests, approve or decline them, then record the
          refund.
        </p>
      </div>
    </header>

    <div v-if="loading" class="adm-skel" aria-busy="true">
      <SkeletonBlock
        v-for="n in 4"
        :key="n"
        height="52px"
        radius="var(--radius-md)"
      />
    </div>

    <div v-else-if="error" class="adm-state" role="alert">
      <p>{{ error }}</p>
      <BaseButton @click="load">Try again</BaseButton>
    </div>

    <template v-else>
      <div class="adm-toolbar">
        <select
          v-model="status"
          class="adm-input"
          aria-label="Filter by status"
        >
          <option value="">All statuses</option>
          <option v-for="(label, key) in RETURN_LABELS" :key="key" :value="key">
            {{ label }}
          </option>
        </select>
      </div>

      <div v-if="filtered.length === 0" class="adm-state">
        <p>No returns match.</p>
      </div>

      <div v-else class="adm-table-wrap">
        <table class="adm-table">
          <thead>
            <tr>
              <th>Order</th>
              <th>Customer</th>
              <th>Requested</th>
              <th>Reason</th>
              <th>Status</th>
              <th class="num">Refund</th>
              <th><span class="sr-only">Actions</span></th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="r in filtered" :key="r.id">
              <td>
                <RouterLink
                  :to="`/admin/orders/${r.orderId}`"
                  class="adm-strong"
                  >{{ r.orderNumber }}</RouterLink
                >
              </td>
              <td>{{ r.customerEmail }}</td>
              <td>{{ formatDate(r.createdAt) }}</td>
              <td>{{ r.reason }}</td>
              <td>
                <BaseBadge :tone="returnTone(r.status)">{{
                  RETURN_LABELS[r.status]
                }}</BaseBadge>
              </td>
              <td class="num">
                {{
                  r.refundAmount !== undefined
                    ? formatPrice(r.refundAmount)
                    : "—"
                }}
              </td>
              <td>
                <div class="adm-actions">
                  <button type="button" class="adm-link" @click="review(r)">
                    {{
                      r.status === "requested" || r.status === "approved"
                        ? "Review"
                        : "View"
                    }}
                  </button>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </template>

    <BaseModal v-model="modalOpen" title="Return request">
      <div v-if="selected" class="adm-form">
        <p>
          <strong>{{ selected.orderNumber }}</strong> ·
          {{ selected.customerEmail }}
          <BaseBadge :tone="returnTone(selected.status)">{{
            RETURN_LABELS[selected.status]
          }}</BaseBadge>
        </p>

        <ul class="adm-form">
          <li
            v-for="item in selected.items"
            :key="item.orderItemId"
            class="adm-muted"
          >
            <strong style="color: var(--color-text)">{{
              itemName(selected, item)
            }}</strong>
            × {{ item.quantity }}: {{ item.reason }}
          </li>
        </ul>

        <p v-if="formError" class="adm-form-error" role="alert">
          {{ formError }}
        </p>

        <div>
          <label class="adm-label" for="return-note">Note (optional)</label>
          <textarea
            id="return-note"
            v-model="note"
            class="adm-textarea"
            rows="3"
            :disabled="
              selected.status === 'rejected' || selected.status === 'completed'
            "
          />
        </div>

        <BaseInput
          v-if="
            selected.status === 'approved' || selected.status === 'completed'
          "
          v-model="refund"
          label="Refund amount (USD)"
          hint="Record the amount you refunded to the customer."
          :disabled="selected.status === 'completed'"
        />
      </div>

      <template #footer>
        <template v-if="selected?.status === 'requested'">
          <BaseButton
            variant="danger"
            :loading="saving"
            @click="decide('rejected')"
            >Decline</BaseButton
          >
          <BaseButton :loading="saving" @click="decide('approved')"
            >Approve</BaseButton
          >
        </template>
        <template v-else-if="selected?.status === 'approved'">
          <BaseButton variant="secondary" @click="modalOpen = false"
            >Close</BaseButton
          >
          <BaseButton :loading="saving" @click="decide('completed')"
            >Mark refunded and completed</BaseButton
          >
        </template>
        <BaseButton v-else variant="secondary" @click="modalOpen = false"
          >Close</BaseButton
        >
      </template>
    </BaseModal>
  </div>
</template>
