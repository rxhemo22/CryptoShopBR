import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import apiClient from '@/api/client'
import type { User } from '@/types/models'
import type { LoginRequest, RegisterRequest, AuthResponse } from '@/types/api'

export const useAuthStore = defineStore('auth', () => {
  // ─── State ─────────────────────────────────────────────────────────────────
  const user = ref<User | null>(null)
  const accessToken = ref<string | null>(null)
  const loading = ref(false)
  const error = ref<string | null>(null)

  // ─── Getters ───────────────────────────────────────────────────────────────
  const isAuthenticated = computed(() => !!user.value && !!accessToken.value)
  const isAdmin = computed(() => user.value?.role === 'admin')
  const isEmailVerified = computed(() => user.value?.isEmailVerified ?? false)

  // ─── Actions ───────────────────────────────────────────────────────────────

  async function login(credentials: LoginRequest): Promise<void> {
    loading.value = true
    error.value = null
    try {
      const response = await apiClient.post<{ success: boolean; data: AuthResponse }>(
        '/api/auth/login',
        credentials,
      )
      const { user: userData, accessToken: token } = response.data.data
      user.value = userData
      accessToken.value = token
    } catch (err: unknown) {
      const msg = getErrorMessage(err)
      error.value = msg
      throw err
    } finally {
      loading.value = false
    }
  }

  async function register(data: RegisterRequest): Promise<void> {
    loading.value = true
    error.value = null
    try {
      const response = await apiClient.post<{ success: boolean; data: AuthResponse }>(
        '/api/auth/register',
        data,
      )
      const { user: userData, accessToken: token } = response.data.data
      user.value = userData
      accessToken.value = token
    } catch (err: unknown) {
      error.value = getErrorMessage(err)
      throw err
    } finally {
      loading.value = false
    }
  }

  async function logout(): Promise<void> {
    try {
      if (accessToken.value) {
        await apiClient.post('/api/auth/logout')
      }
    } catch {
      // ignore logout errors
    } finally {
      user.value = null
      accessToken.value = null
      error.value = null
    }
  }

  async function loadUser(): Promise<void> {
    if (!accessToken.value) return
    try {
      const response = await apiClient.get<{ success: boolean; data: User }>('/api/auth/me')
      user.value = response.data.data ?? null
    } catch {
      user.value = null
      accessToken.value = null
    }
  }

  async function refreshAccessToken(): Promise<string> {
    const response = await apiClient.post<{ success: boolean; data: { accessToken: string } }>(
      '/api/auth/refresh',
    )
    const token = response.data.data.accessToken
    accessToken.value = token
    return token
  }

  async function forgotPassword(email: string): Promise<void> {
    await apiClient.post('/api/auth/forgot-password', { email })
  }

  async function resetPassword(token: string, password: string): Promise<void> {
    await apiClient.post('/api/auth/reset-password', { token, password })
  }

  function clearError(): void {
    error.value = null
  }

  return {
    // State
    user,
    accessToken,
    loading,
    error,
    // Getters
    isAuthenticated,
    isAdmin,
    isEmailVerified,
    // Actions
    login,
    register,
    logout,
    loadUser,
    refreshAccessToken,
    forgotPassword,
    resetPassword,
    clearError,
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
