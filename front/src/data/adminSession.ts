import { computed } from 'vue'
import { api, setToken, token } from '@/api/client'

export const isAdmin = computed(() => !!token.value)

/** Throws ApiError with a readable message when the password is wrong. */
export async function login(password: string): Promise<void> {
  const res = await api<{ token: string }>('POST', '/auth/login', { password })
  setToken(res.token)
}

export function logout(): void {
  setToken(null)
}
