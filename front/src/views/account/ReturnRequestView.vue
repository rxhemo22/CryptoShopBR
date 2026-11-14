<script setup lang="ts">
import { computed, ref, watch } from "vue";
import { RouterLink, useRoute, useRouter } from "vue-router";
import { createReturn, getMyOrder, listReturnsForOrder } from "@/api/orders";
import { useUiStore } from "@/stores/ui";
import type { Order } from "@/types/models";
import BaseButton from "@/components/ui/BaseButton.vue";
import BaseSelect from "@/components/ui/BaseSelect.vue";
import SkeletonBlock from "@/components/ui/SkeletonBlock.vue";

interface Line {
  orderItemId: string;
  name: string;
  detail: string;
  image?: string;
  max: number;
  selected: boolean;
  qty: string;
  reason: string;
}

const REASONS = [
  "Too small",
  "Too large",
  "Not as described",
  "Damaged or defective",
  "Changed my mind",
  "Other",
].map((r) => ({ value: r, label: r }));

const route = useRoute();
const router = useRouter();
const ui = useUiStore();

const order = ref<Order | null>(null);
const lines = ref<Line[]>([]);
const details = ref("");
const loading = ref(true);
const notFound = ref(false);
const alreadyReturned = ref(false);
const error = ref("");
const formError = ref("");
const submitting = ref(false);

let requestId = 0;

async function load(id: string) {
  const current = ++requestId;
  loading.value = true;
  notFound.value = false;
  alreadyReturned.value = false;
  error.value = "";
  try {
    const found = await getMyOrder(id);
    if (current !== requestId) return;
    if (!found) {
      notFound.value = true;
      return;
    }
    order.value = found;

    const existing = await listReturnsForOrder(id).catch(() => []);
    if (current !== requestId) return;
    alreadyReturned.value = existing.some((r) => r.status !== "rejected");

    lines.value = found.items.map((i) => ({
      orderItemId: i.id,
      name: i.name,
      detail: [i.color, i.size && i.size !== "One size" ? i.size : ""]
        .filter(Boolean)
        .join(" · "),
      image: i.image,
      max: i.quantity,
      selected: false,
      qty: "1",
      reason: "",
    }));
  } catch {
    if (current !== requestId) return;
    error.value = "We could not load this order. Please try again.";
  } finally {
    if (current === requestId) loading.value = false;
  }
}

watch(
  () => route.params.id,
  (id) => {
    if (route.name !== "account-order-return" || typeof id !== "string") return;
    load(id);
  },
  { immediate: true },
);

const eligible = computed(
  () => order.value?.status === "delivered" && !alreadyReturned.value,
);

function qtyOptions(max: number) {
  return Array.from({ length: max }, (_, i) => ({
    value: String(i + 1),
    label: String(i + 1),
  }));
}

async function submit() {
  formError.value = "";
  if (!order.value) return;

  const chosen = lines.value.filter((l) => l.selected);
  if (chosen.length === 0) {
    formError.value = "Select at least one item to return.";
    return;
  }
  if (chosen.some((l) => !l.reason)) {
    formError.value = "Choose a reason for each selected item.";
    return;
  }

  submitting.value = true;
  try {
    await createReturn({
      orderId: order.value.id,
      reason: details.value.trim() || chosen[0].reason,
      items: chosen.map((l) => ({
        orderItemId: l.orderItemId,
        quantity: Number(l.qty),
        reason: l.reason,
      })),
    });
    ui.toastSuccess(
      "Return requested",
      "We will email you once it has been reviewed.",
    );
    router.push(`/account/orders/${order.value.id}`);
  } catch {
    formError.value =
      "We could not submit your return request. Please try again.";
  } finally {
    submitting.value = false;
  }
}
</script>

<template>
  <div class="view container">
    <nav class="crumbs" aria-label="Breadcrumb">
      <RouterLink to="/account/orders">Orders</RouterLink>
      <span aria-hidden="true">/</span>
      <RouterLink v-if="order" :to="`/account/orders/${order.id}`">{{
        order.orderNumber
      }}</RouterLink>
      <span v-if="order" aria-hidden="true">/</span>
      <span class="current">Return</span>
    </nav>

    <div v-if="loading" class="skel" aria-busy="true">
      <SkeletonBlock height="2rem" width="45%" />
      <SkeletonBlock height="200px" radius="var(--radius-lg)" />
    </div>

    <div v-else-if="error" class="state" role="alert">
      <p>{{ error }}</p>
      <BaseButton @click="load(String(route.params.id))">Try again</BaseButton>
    </div>

    <div v-else-if="notFound || !order" class="state">
      <h1>Order not found</h1>
      <BaseButton to="/account/orders">Back to orders</BaseButton>
    </div>

    <div v-else-if="!eligible" class="state">
      <h1>Return not available</h1>
      <p v-if="alreadyReturned">
        A return has already been requested for this order.
      </p>
      <p v-else>Returns can only be requested for delivered orders.</p>
      <BaseButton :to="`/account/orders/${order.id}`">Back to order</BaseButton>
    </div>

    <template v-else>
      <h1>Request a return</h1>
      <p class="intro">
        Order {{ order.orderNumber }}. Select the items you want to send back.
      </p>

      <form class="form" novalidate @submit.prevent="submit">
        <p v-if="formError" class="form-error" role="alert">{{ formError }}</p>

        <ul class="lines">
          <li
            v-for="l in lines"
            :key="l.orderItemId"
            class="line"
            :class="{ on: l.selected }"
          >
            <label class="pick">
              <input v-model="l.selected" type="checkbox" />
              <img :src="l.image" alt="" class="img" />
              <span class="info">
                <span class="name">{{ l.name }}</span>
                <span v-if="l.detail" class="detail">{{ l.detail }}</span>
              </span>
            </label>

            <div v-if="l.selected" class="options">
              <BaseSelect
                v-if="l.max > 1"
                v-model="l.qty"
                label="Quantity"
                :options="qtyOptions(l.max)"
              />
              <BaseSelect
                v-model="l.reason"
                label="Reason"
                placeholder="Choose a reason"
                :options="REASONS"
                required
              />
            </div>
          </li>
        </ul>

        <div class="more">
          <label for="return-details" class="more-label"
            >Anything else we should know? (optional)</label
          >
          <textarea
            id="return-details"
            v-model="details"
            rows="4"
            maxlength="500"
          />
        </div>

        <div class="actions">
          <BaseButton :to="`/account/orders/${order.id}`" variant="secondary"
            >Cancel</BaseButton
          >
          <BaseButton type="submit" :loading="submitting"
            >Submit return request</BaseButton
          >
        </div>
      </form>
    </template>
  </div>
</template>

<style scoped>
.crumbs {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-2);
  margin-bottom: var(--space-4);
  font-size: var(--text-sm);
  color: var(--color-text-muted);
}
.crumbs a:hover {
  color: var(--color-text);
  text-decoration: underline;
}
.current {
  color: var(--color-text);
}

.skel {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
}
.intro {
  margin-top: var(--space-2);
  color: var(--color-text-muted);
}

.form {
  max-width: 720px;
  margin-top: var(--space-6);
  display: flex;
  flex-direction: column;
  gap: var(--space-5);
}
.form-error {
  padding: var(--space-3) var(--space-4);
  background: var(--color-danger-bg);
  color: var(--color-danger);
  border-radius: var(--radius-md);
  font-size: var(--text-sm);
}

.lines {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
}
.line {
  border: 1px solid var(--color-border);
  border-radius: var(--radius-lg);
}
.line.on {
  border-color: var(--color-primary);
}
.pick {
  display: flex;
  align-items: center;
  gap: var(--space-4);
  padding: var(--space-4);
  cursor: pointer;
}
.pick input {
  width: 18px;
  height: 18px;
  accent-color: var(--color-primary);
}
.img {
  width: 52px;
  height: 65px;
  object-fit: cover;
  border-radius: var(--radius-sm);
  background: var(--color-surface);
}
.info {
  display: flex;
  flex-direction: column;
}
.name {
  font-weight: 500;
}
.detail {
  font-size: var(--text-sm);
  color: var(--color-text-muted);
}
.options {
  display: grid;
  gap: var(--space-3);
  padding: 0 var(--space-4) var(--space-4);
}

.more {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
}
.more-label {
  font-size: var(--text-sm);
  font-weight: 500;
}
.more textarea {
  width: 100%;
  padding: 0.65rem 0.8rem;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  resize: vertical;
}
.more textarea:focus {
  outline: none;
  border-color: var(--color-primary);
  box-shadow: 0 0 0 3px rgba(17, 17, 17, 0.1);
}

.actions {
  display: flex;
  gap: var(--space-3);
  flex-wrap: wrap;
}

.state {
  padding: var(--space-8) var(--space-4);
  text-align: center;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--space-3);
}
.state p {
  color: var(--color-text-muted);
}

@media (min-width: 640px) {
  .options {
    grid-template-columns: 120px 1fr;
  }
}
</style>
