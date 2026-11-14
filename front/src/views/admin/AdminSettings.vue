<script setup lang="ts">
import { onMounted, reactive, ref } from "vue";
import { getSettings, saveSettings } from "@/api/admin";
import { useUiStore } from "@/stores/ui";
import BaseButton from "@/components/ui/BaseButton.vue";
import BaseInput from "@/components/ui/BaseInput.vue";
import BaseSelect from "@/components/ui/BaseSelect.vue";
import SkeletonBlock from "@/components/ui/SkeletonBlock.vue";

const ui = useUiStore();

const CURRENCIES = ["USD", "EUR", "GBP"].map((c) => ({ value: c, label: c }));

const form = reactive({
  storeName: "",
  supportEmail: "",
  currency: "USD",
  flatShipping: "",
  freeThreshold: "",
  taxRate: "",
  lowStock: "",
  guestCheckout: true,
});

const errors = ref<Record<string, string>>({});
const loading = ref(true);
const loadError = ref("");
const saving = ref(false);

const dollars = (cents: number) => (cents / 100).toFixed(2);

function money(text: string): number | null {
  const t = text.trim();
  if (t === "") return null;
  const n = Number(t);
  return Number.isFinite(n) && n >= 0 ? Math.round(n * 100) : null;
}

async function load() {
  loading.value = true;
  loadError.value = "";
  try {
    const s = await getSettings();
    form.storeName = s.storeName;
    form.supportEmail = s.supportEmail;
    form.currency = s.currency;
    form.flatShipping = dollars(s.flatShippingCents);
    form.freeThreshold = dollars(s.freeShippingThresholdCents);
    form.taxRate = String(s.taxRatePercent);
    form.lowStock = String(s.lowStockThreshold);
    form.guestCheckout = s.guestCheckout;
  } catch {
    loadError.value = "We could not load the settings. Please try again.";
  } finally {
    loading.value = false;
  }
}

function validate(): boolean {
  const e: Record<string, string> = {};
  if (!form.storeName.trim()) e.storeName = "Enter a store name.";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.supportEmail.trim()))
    e.supportEmail = "Enter a valid email address.";
  if (money(form.flatShipping) === null)
    e.flatShipping = "Enter an amount, for example 5.90.";
  if (money(form.freeThreshold) === null)
    e.freeThreshold = "Enter an amount, or 0 to turn off free shipping.";
  const tax = Number(form.taxRate);
  if (
    form.taxRate.trim() === "" ||
    !Number.isFinite(tax) ||
    tax < 0 ||
    tax > 100
  )
    e.taxRate = "Enter a percentage from 0 to 100.";
  const low = Number(form.lowStock);
  if (form.lowStock.trim() === "" || !Number.isInteger(low) || low < 0)
    e.lowStock = "Enter a whole number of 0 or more.";
  errors.value = e;
  return Object.keys(e).length === 0;
}

async function submit() {
  if (!validate()) return;
  saving.value = true;
  try {
    await saveSettings({
      storeName: form.storeName.trim(),
      supportEmail: form.supportEmail.trim(),
      currency: form.currency,
      flatShippingCents: money(form.flatShipping) as number,
      freeShippingThresholdCents: money(form.freeThreshold) as number,
      taxRatePercent: Number(form.taxRate),
      lowStockThreshold: Number(form.lowStock),
      guestCheckout: form.guestCheckout,
    });
    ui.toastSuccess("Settings saved");
  } catch {
    ui.toastError("Could not save the settings", "Please try again.");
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
        <h1>Settings</h1>
        <p class="adm-sub">Store details, shipping and stock alerts.</p>
      </div>
    </header>

    <div v-if="loading" class="adm-skel" aria-busy="true">
      <SkeletonBlock height="200px" radius="var(--radius-lg)" />
      <SkeletonBlock height="200px" radius="var(--radius-lg)" />
    </div>

    <div v-else-if="loadError" class="adm-state" role="alert">
      <p>{{ loadError }}</p>
      <BaseButton @click="load">Try again</BaseButton>
    </div>

    <form v-else class="adm-form" novalidate @submit.prevent="submit">
      <p class="adm-notice">
        In demo mode these settings are kept in memory and the shop does not
        read them yet. They take effect once the backend is connected.
      </p>

      <section class="adm-panel">
        <h2>Store</h2>
        <div class="adm-grid-2">
          <BaseInput
            v-model="form.storeName"
            label="Store name"
            :error="errors.storeName"
            required
          />
          <BaseInput
            v-model="form.supportEmail"
            label="Support email"
            type="email"
            :error="errors.supportEmail"
            required
          />
          <BaseSelect
            v-model="form.currency"
            label="Currency"
            :options="CURRENCIES"
          />
        </div>
        <div style="margin-top: var(--space-4)">
          <label class="adm-check"
            ><input v-model="form.guestCheckout" type="checkbox" /> Allow guest
            checkout</label
          >
        </div>
      </section>

      <section class="adm-panel">
        <h2>Shipping and tax</h2>
        <div class="adm-grid-3">
          <BaseInput
            v-model="form.flatShipping"
            label="Flat shipping"
            :error="errors.flatShipping"
            required
          />
          <BaseInput
            v-model="form.freeThreshold"
            label="Free shipping over"
            hint="Order subtotal. Use 0 to turn off."
            :error="errors.freeThreshold"
            required
          />
          <BaseInput
            v-model="form.taxRate"
            label="Tax rate (%)"
            :error="errors.taxRate"
            required
          />
        </div>
      </section>

      <section class="adm-panel">
        <h2>Inventory</h2>
        <div class="adm-grid-3">
          <BaseInput
            v-model="form.lowStock"
            label="Low stock at or below"
            hint="Used on the dashboard and inventory page."
            :error="errors.lowStock"
            required
          />
        </div>
      </section>

      <div class="adm-actions">
        <BaseButton type="submit" :loading="saving">Save settings</BaseButton>
      </div>
    </form>
  </div>
</template>
