import { defineStore } from "pinia";
import { computed, ref, watch } from "vue";

export interface CartLine {
  productId: string;
  variantSku: string;
  name: string;
  image?: string;
  size: string;
  color: string;
  /** Display only. The server recalculates every price at checkout. */
  unitPriceMinor: number;
  quantity: number;
  /** Stock known when the item was added. A display hint only. */
  maxQuantity?: number;
}

export interface CartCorrection {
  variantSku: string;
  available?: number;
  unitPriceMinor?: number;
}

export const MAX_PER_LINE = 10;
const STORAGE_KEY = "cart:v1";

function isCartLine(v: unknown): v is CartLine {
  if (typeof v !== "object" || v === null) return false;
  const o = v as Record<string, unknown>;
  return (
    typeof o.productId === "string" &&
    typeof o.variantSku === "string" &&
    typeof o.name === "string" &&
    typeof o.size === "string" &&
    typeof o.color === "string" &&
    Number.isInteger(o.unitPriceMinor) &&
    Number.isInteger(o.quantity) &&
    (o.quantity as number) > 0
  );
}

function load(): CartLine[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter(isCartLine) : [];
  } catch {
    return [];
  }
}

export const useCartStore = defineStore("cart", () => {
  const items = ref<CartLine[]>(load());
  const drawerOpen = ref(false);

  const itemCount = computed(() =>
    items.value.reduce((sum, i) => sum + i.quantity, 0),
  );
  const subtotalMinor = computed(() =>
    items.value.reduce((sum, i) => sum + i.unitPriceMinor * i.quantity, 0),
  );
  const isEmpty = computed(() => items.value.length === 0);

  watch(
    items,
    (value) => {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(value));
      } catch {
        /* storage unavailable: the cart still works for this session */
      }
    },
    { deep: true },
  );

  function clamp(quantity: number, max?: number): number {
    const cap = Math.min(MAX_PER_LINE, max ?? MAX_PER_LINE);
    return Math.max(0, Math.min(Math.floor(quantity), cap));
  }

  function addItem(line: CartLine): { quantity: number; capped: boolean } {
    const existing = items.value.find((i) => i.variantSku === line.variantSku);
    const max = line.maxQuantity ?? existing?.maxQuantity;
    const wanted = (existing?.quantity ?? 0) + line.quantity;
    const quantity = clamp(wanted, max);
    if (quantity <= 0) return { quantity: 0, capped: true };

    if (existing) {
      existing.quantity = quantity;
      existing.maxQuantity = max;
      existing.unitPriceMinor = line.unitPriceMinor;
    } else {
      items.value.push({ ...line, quantity, maxQuantity: max });
    }
    return { quantity, capped: quantity < wanted };
  }

  function setQuantity(variantSku: string, quantity: number): void {
    const line = items.value.find((i) => i.variantSku === variantSku);
    if (!line) return;
    const next = clamp(quantity, line.maxQuantity);
    if (next <= 0) removeItem(variantSku);
    else line.quantity = next;
  }

  function removeItem(variantSku: string): void {
    items.value = items.value.filter((i) => i.variantSku !== variantSku);
  }

  function clear(): void {
    items.value = [];
  }

  /** Apply stock and price changes reported by the server. Returns messages to show the customer. */
  function applyServerCorrections(corrections: CartCorrection[]): string[] {
    const notices: string[] = [];
    for (const c of corrections) {
      const line = items.value.find((i) => i.variantSku === c.variantSku);
      if (!line) continue;
      const label = `${line.name} (${line.size}, ${line.color})`;

      if (c.available !== undefined) {
        if (c.available <= 0) {
          removeItem(line.variantSku);
          notices.push(`${label} is no longer available and was removed.`);
          continue;
        }
        line.maxQuantity = c.available;
        if (line.quantity > c.available) {
          line.quantity = c.available;
          notices.push(
            `Only ${c.available} of ${label} left. We updated your quantity.`,
          );
        }
      }
      if (
        c.unitPriceMinor !== undefined &&
        c.unitPriceMinor !== line.unitPriceMinor
      ) {
        line.unitPriceMinor = c.unitPriceMinor;
        notices.push(`The price of ${label} changed.`);
      }
    }
    return notices;
  }

  function openDrawer(): void {
    drawerOpen.value = true;
  }
  function closeDrawer(): void {
    drawerOpen.value = false;
  }

  return {
    items,
    drawerOpen,
    itemCount,
    subtotalMinor,
    isEmpty,
    addItem,
    setQuantity,
    removeItem,
    clear,
    applyServerCorrections,
    openDrawer,
    closeDrawer,
  };
});
