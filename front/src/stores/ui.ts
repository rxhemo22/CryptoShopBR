import { defineStore } from "pinia";
import { ref } from "vue";

export type ToastType = "success" | "error" | "warning" | "info";

export interface Toast {
  id: string;
  type: ToastType;
  title: string;
  message?: string;
  duration: number;
}

const MAX_TOASTS = 4;

export const useUiStore = defineStore("ui", () => {
  // ─── State ─────────────────────────────────────────────────────────────────
  const isLoading = ref(false);
  const loadingMessage = ref<string | undefined>(undefined);
  const toasts = ref<Toast[]>([]);

  // ─── Loading ───────────────────────────────────────────────────────────────
  function setLoading(value: boolean, message?: string): void {
    isLoading.value = value;
    loadingMessage.value = value ? message : undefined;
  }

  function startLoading(message?: string): void {
    setLoading(true, message);
  }

  function stopLoading(): void {
    setLoading(false);
  }

  // ─── Toasts ────────────────────────────────────────────────────────────────
  function addToast(
    type: ToastType,
    title: string,
    message?: string,
    duration = 4000,
  ): string {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2)}`;
    toasts.value.push({ id, type, title, message, duration });

    // Keep the screen tidy: drop the oldest toasts beyond the limit
    while (toasts.value.length > MAX_TOASTS) toasts.value.shift();

    if (duration > 0) {
      setTimeout(() => removeToast(id), duration);
    }
    return id;
  }

  function removeToast(id: string): void {
    const index = toasts.value.findIndex((t) => t.id === id);
    if (index !== -1) toasts.value.splice(index, 1);
  }

  function clearToasts(): void {
    toasts.value = [];
  }

  function toast(title: string, message?: string): string {
    return addToast("info", title, message);
  }

  function toastSuccess(title: string, message?: string): string {
    return addToast("success", title, message);
  }

  function toastError(title: string, message?: string): string {
    return addToast("error", title, message, 6000);
  }

  function toastWarning(title: string, message?: string): string {
    return addToast("warning", title, message, 5000);
  }

  return {
    isLoading,
    loadingMessage,
    toasts,
    setLoading,
    startLoading,
    stopLoading,
    addToast,
    removeToast,
    clearToasts,
    toast,
    toastSuccess,
    toastError,
    toastWarning,
  };
});
