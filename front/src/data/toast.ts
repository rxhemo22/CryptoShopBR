import { reactive } from 'vue'

export interface Toast {
  id: number
  text: string
  kind: 'ok' | 'err'
  action?: { label: string; run: () => void }
  ms: number
}

export const toasts = reactive<Toast[]>([])
let seq = 0

export function dismissToast(id: number): void {
  const i = toasts.findIndex((t) => t.id === id)
  if (i >= 0) toasts.splice(i, 1)
}

export function pushToast(text: string, kind: 'ok' | 'err' = 'ok', action?: Toast['action'], ms = 3200): number {
  const id = ++seq
  toasts.push({ id, text, kind, action, ms })
  setTimeout(() => dismissToast(id), ms)
  return id
}
