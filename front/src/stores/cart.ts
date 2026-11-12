import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import apiClient from '@/api/client'
import type { CartItem } from '@/types/models'
import type { AddToCartRequest, UpdateCartItemRequest } from '@/types/api'

export const useCartStore = defineStore('cart', () => {
  // ─── State ─────────────────────────────────────────────────────────────────
  const items = ref<CartItem[]>([])
  const loading = ref(false)
  const error = ref<string | null>(null)

  // ─── Getters ───────────────────────────────────────────────────────────────
  const itemCount = computed(() =>
    items.value.reduce((sum, item) => sum + item.quantity, 0),
  )

  const subtotal = computed(() =>
    items.value.reduce((sum, item) => sum + item.price * item.quantity, 0),
  )

  const isEmpty = computed(() => items.value.length === 0)

  // ─── Actions ───────────────────────────────────────────────────────────────

  async function fetchCart(): Promise<void> {
    loading.value = true
    try {
      const response = await apiClient.get<{ success: boolean; data: { items: CartItem[] } }>(
        '/api/cart',
      )
      items.value = response.data.data?.items ?? []
    } catch (err) {
      error.value = getErrorMessage(err)
    } finally {
      loading.value = false
    }
  }

  async function addItem(request: AddToCartRequest): Promise<void> {
    loading.value = true
    try {
      const response = await apiClient.post<{ success: boolean; data: { items: CartItem[] } }>(
        '/api/cart/items',
        request,
      )
      items.value = response.data.data?.items ?? []
    } catch (err) {
      error.value = getErrorMessage(err)
      throw err
    } finally {
      loading.value = false
    }
  }

  async function updateQuantity(itemId: string, quantity: number): Promise<void> {
    loading.value = true
    try {
      const request: UpdateCartItemRequest = { quantity }
      const response = await apiClient.put<{ success: boolean; data: { items: CartItem[] } }>(
        `/api/cart/items/${itemId}`,
        request,
      )
      items.value = response.data.data?.items ?? []
    } catch (err) {
      error.value = getErrorMessage(err)
      throw err
    } finally {
      loading.value = false
    }
  }

  async function removeItem(itemId: string): Promise<void> {
    loading.value = true
    try {
      const response = await apiClient.delete<{ success: boolean; data: { items: CartItem[] } }>(
        `/api/cart/items/${itemId}`,
      )
      items.value = response.data.data?.items ?? []
    } catch (err) {
      error.value = getErrorMessage(err)
      throw err
    } finally {
      loading.value = false
    }
  }

  async function clear(): Promise<void> {
    loading.value = true
    try {
      await apiClient.delete('/api/cart')
      items.value = []
    } catch (err) {
      error.value = getErrorMessage(err)
      throw err
    } finally {
      loading.value = false
    }
  }

  function clearError(): void {
    error.value = null
  }

  // Optimistic local add (before server confirms)
  function addItemLocally(item: CartItem): void {
    const existing = items.value.find(
      (i) => i.productId === item.productId && i.variantSku === item.variantSku,
    )
    if (existing) {
      existing.quantity += item.quantity
    } else {
      items.value.push(item)
    }
  }

  return {
    // State
    items,
    loading,
    error,
    // Getters
    itemCount,
    subtotal,
    isEmpty,
    // Actions
    fetchCart,
    addItem,
    updateQuantity,
    removeItem,
    clear,
    clearError,
    addItemLocally,
  }
})

function getErrorMessage(err: unknown): string {
  if (typeof err === 'object' && err !== null) {
    const axiosErr = err as {
      response?: { data?: { message?: string } }
      message?: string
    }
    return axiosErr.response?.data?.message ?? axiosErr.message ?? 'An error occurred'
  }
  return 'An error occurred'
}
