<script setup lang="ts">
import { computed, ref, watch } from "vue";
import { RouterLink, useRoute } from "vue-router";
import {
  NEXT_STATUSES,
  adminGetOrder,
  adminUpdateOrderStatus,
} from "@/api/admin";
import type { AdminOrder } from "@/api/admin";
import { useUiStore } from "@/stores/ui";
import type { OrderStatus } from "@/types/models";
import { formatDateTime, formatOrderStatus, formatPrice } from "@/utils/format";
import { orderTone } from "@/utils/tone";
import BaseBadge from "@/components/ui/BaseBadge.vue";
import BaseButton from "@/components/ui/BaseButton.vue";
import BaseInput from "@/components/ui/BaseInput.vue";
import BaseSelect from "@/components/ui/BaseSelect.vue";
import SkeletonBlock from "@/components/ui/SkeletonBlock.vue";

const route = useRoute();
const ui = useUiStore();

const order = ref<AdminOrder | null>(null);
const loading = ref(true);
const notFound = ref(false);
const error = ref("");

const nextStatus = ref("");
const tracking = ref("");
const carrier = ref("");
const saving = ref(false);
const formError = ref("");

let requestId = 0;

async function load(id: string) {
  const current = ++requestId;
  loading.value = true;
  notFound.value = false;
  error.value = "";
  try {
    const found = await adminGetOrder(id);
    if (current !== requestId) return;
    if (!found) {
      order.value = null;
      notFound.value = true;
      return;
    }
    order.value = found;
    tracking.value = found.trackingNumber ?? "";
    carrier.value = found.carrier ?? "";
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
    if (route.name !== "admin-order-detail" || typeof id !== "string") return;
    load(id);
  },
  { immediate: true },
);

const options = computed(() =>
  (order.value ? NEXT_STATUSES[order.value.status] : []).map((s) => ({
    value: s,
    label: formatOrderStatus(s),
  })),
);

async function applyStatus() {
  if (!order.value || !nextStatus.value) return;
  const status = nextStatus.value as OrderStatus;
  formError.value = "";

  if (status === "shipped" && !tracking.value.trim()) {
    formError.value =
      "Enter a tracking number before marking the order as shipped.";
    return;
  }
  if (
    (status === "cancelled" || status === "refunded") &&
    !window.confirm(
      `Mark this order as ${formatOrderStatus(status).toLowerCase()}?`,
    )
  ) {
    return;
  }

  saving.value = true;
  try {
    order.value = await adminUpdateOrderStatus(
      order.value.id,
      status,
      status === "shipped"
        ? {
            trackingNumber: tracking.value.trim(),
            carrier: carrier.value.trim() || undefined,
          }
        : undefined,
    );
    nextStatus.value = "";
    ui.toastSuccess(
      "Order updated",
      `Now: ${formatOrderStatus(order.value.status)}`,
    );
  } catch (err) {
    formError.value =
      err instanceof Error ? err.message : "We could not update the order.";
  } finally {
    saving.value = false;
  }
}
</script>

<template>
  <div>
    <nav class="adm-crumbs" aria-label="Breadcrumb">
      <RouterLink to="/admin/orders">Orders</RouterLink>
      <span aria-hidden="true">/</span>
      <span>{{ order?.orderNumber ?? "Order" }}</span>
    </nav>

    <div v-if="loading" class="adm-skel" aria-busy="true">
      <SkeletonBlock height="2rem" width="40%" />
      <SkeletonBlock height="220px" radius="var(--radius-lg)" />
    </div>

    <div v-else-if="error" class="adm-state" role="alert">
      <p>{{ error }}</p>
      <BaseButton @click="load(String(route.params.id))">Try again</BaseButton>
    </div>

    <div v-else-if="notFound || !order" class="adm-state">
      <h1>Order not found</h1>
      <BaseButton to="/admin/orders">Back to orders</BaseButton>
    </div>

    <template v-else>
      <header class="adm-head">
        <div>
          <h1>Order {{ order.orderNumber }}</h1>
          <p class="adm-sub">Placed {{ formatDateTime(order.createdAt) }}</p>
        </div>
        <BaseBadge :tone="orderTone(order.status)">{{
          formatOrderStatus(order.status)
        }}</BaseBadge>
      </header>

      <div class="adm-split">
        <div>
          <section class="adm-panel">
            <h2>Items</h2>
            <div class="adm-table-wrap">
              <table class="adm-table">
                <thead>
                  <tr>
                    <th>Item</th>
                    <th class="num">Price</th>
                    <th class="num">Qty</th>
                    <th class="num">Total</th>
                  </tr>
                </thead>
                <tbody>
                  <tr v-for="i in order.items" :key="i.id">
                    <td>
                      <div class="adm-cell">
                        <img
                          v-if="i.image"
                          :src="i.image"
                          alt=""
                          class="adm-thumb"
                        />
                        <div>
                          <p class="adm-strong">{{ i.name }}</p>
                          <p class="adm-muted">
                            {{
                              [
                                i.color,
                                i.size && i.size !== "One size" ? i.size : "",
                              ]
                                .filter(Boolean)
                                .join(" · ")
                            }}
                            <template v-if="i.color || i.size"> · </template
                            >{{ i.variantSku }}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td class="num">{{ formatPrice(i.price) }}</td>
                    <td class="num">{{ i.quantity }}</td>
                    <td class="num">{{ formatPrice(i.price * i.quantity) }}</td>
                  </tr>
                </tbody>
              </table>
            </div>
            <dl class="adm-kv" style="margin-top: var(--space-4)">
              <div>
                <dt>Subtotal</dt>
                <dd>{{ formatPrice(order.subtotal) }}</dd>
              </div>
              <div>
                <dt>Shipping</dt>
                <dd>
                  {{
                    order.shippingCost === 0
                      ? "Free"
                      : formatPrice(order.shippingCost)
                  }}
                </dd>
              </div>
              <div>
                <dt>Tax</dt>
                <dd>{{ formatPrice(order.tax) }}</dd>
              </div>
              <div class="grand">
                <dt>Total</dt>
                <dd>{{ formatPrice(order.total) }}</dd>
              </div>
            </dl>
          </section>
        </div>

        <aside>
          <section class="adm-panel">
            <h2>Update status</h2>
            <p v-if="options.length === 0" class="adm-muted">
              This order is final. No further changes are possible.
            </p>
            <form
              v-else
              class="adm-form"
              novalidate
              @submit.prevent="applyStatus"
            >
              <p v-if="formError" class="adm-form-error" role="alert">
                {{ formError }}
              </p>
              <BaseSelect
                v-model="nextStatus"
                label="Change to"
                placeholder="Choose a status"
                :options="options"
              />
              <template v-if="nextStatus === 'shipped'">
                <BaseInput
                  v-model="tracking"
                  label="Tracking number"
                  required
                />
                <BaseInput v-model="carrier" label="Carrier (optional)" />
              </template>
              <BaseButton
                type="submit"
                :loading="saving"
                :disabled="!nextStatus"
                >Update status</BaseButton
              >
            </form>
          </section>

          <section class="adm-panel">
            <h2>Customer</h2>
            <p class="adm-strong">
              {{ order.shippingAddress.firstName }}
              {{ order.shippingAddress.lastName }}
            </p>
            <p class="adm-muted">
              {{ order.customerEmail
              }}{{ order.userId ? "" : " (guest checkout)" }}
            </p>
          </section>

          <section class="adm-panel">
            <h2>Shipping address</h2>
            <address
              class="adm-muted"
              style="font-style: normal; display: flex; flex-direction: column"
            >
              <span>{{ order.shippingAddress.line1 }}</span>
              <span v-if="order.shippingAddress.line2">{{
                order.shippingAddress.line2
              }}</span>
              <span
                >{{ order.shippingAddress.city }},
                {{ order.shippingAddress.state }}
                {{ order.shippingAddress.postalCode }}</span
              >
              <span>{{ order.shippingAddress.country }}</span>
              <span v-if="order.shippingAddress.phone">{{
                order.shippingAddress.phone
              }}</span>
            </address>
          </section>

          <section v-if="order.trackingNumber" class="adm-panel">
            <h2>Tracking</h2>
            <p class="adm-muted">{{ order.carrier }}</p>
            <p class="adm-strong">{{ order.trackingNumber }}</p>
          </section>
        </aside>
      </div>
    </template>
  </div>
</template>
