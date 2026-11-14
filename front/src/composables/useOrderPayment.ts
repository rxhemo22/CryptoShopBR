import { onBeforeUnmount, onMounted, ref } from "vue";
import { ApiRequestError } from "@/api/checkout";
import { getOrderPayment } from "@/api/orders";
import type { OrderPaymentView } from "@/api/orders";
import type { PaymentStatus } from "@/types/models";

const FINAL: PaymentStatus[] = [
  "paid",
  "expired",
  "failed",
  "cancelled",
  "refunded",
  "partially_refunded",
];

export type LoadError = "none" | "notfound" | "network" | "other";

/** Loads an order's payment view and keeps it fresh until the payment reaches a final state. */
export function useOrderPayment(orderNumber: string) {
  const data = ref<OrderPaymentView | null>(null);
  const loading = ref(true);
  const error = ref<LoadError>("none");
  const stale = ref(false); // true when the latest refresh failed and old data is on screen

  let timer: number | undefined;
  let stopped = false;
  let failures = 0;
  let seq = 0;

  async function fetchOnce(): Promise<void> {
    const id = ++seq;
    try {
      const result = await getOrderPayment(orderNumber);
      if (stopped || id !== seq) return;
      data.value = result;
      error.value = "none";
      stale.value = false;
      failures = 0;
    } catch (e) {
      if (stopped || id !== seq) return;
      failures++;
      if (e instanceof ApiRequestError && [401, 403, 404].includes(e.status)) {
        error.value = "notfound";
        stopped = true;
        return;
      }
      if (data.value) {
        stale.value = true;
      } else {
        error.value =
          e instanceof ApiRequestError && e.status === 0 ? "network" : "other";
      }
    } finally {
      if (id === seq) loading.value = false;
    }
  }

  function shouldPoll(): boolean {
    const status = data.value?.paymentStatus;
    return !stopped && !!status && !FINAL.includes(status);
  }

  function schedule(): void {
    window.clearTimeout(timer);
    if (!shouldPoll()) return;
    const delay = Math.min(8000 * 2 ** Math.min(failures, 2), 30000);
    timer = window.setTimeout(async () => {
      if (!document.hidden) await fetchOnce();
      schedule();
    }, delay);
  }

  async function refresh(): Promise<void> {
    window.clearTimeout(timer);
    await fetchOnce();
    schedule();
  }

  function update(view: OrderPaymentView): void {
    data.value = view;
    error.value = "none";
    stale.value = false;
    schedule();
  }

  function onVisible(): void {
    if (!document.hidden && shouldPoll()) void refresh();
  }

  onMounted(async () => {
    await fetchOnce();
    schedule();
    document.addEventListener("visibilitychange", onVisible);
  });

  onBeforeUnmount(() => {
    stopped = true;
    window.clearTimeout(timer);
    document.removeEventListener("visibilitychange", onVisible);
  });

  return { data, loading, error, stale, refresh, update };
}
