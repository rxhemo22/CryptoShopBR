import { api } from '@/api/client'

export interface AuthUser {
  id: string
  email: string
  role: 'customer' | 'admin'
  emailVerified: boolean
  marketingOptIn: boolean
  createdAt: number
}

export function registerAccount(email: string, password: string, marketingOptIn: boolean): Promise<unknown> {
  return api('POST', '/auth/register', { email, password, marketingOptIn })
}

export function verifyWithToken(token: string): Promise<unknown> {
  return api('POST', '/auth/verify-email', { token })
}

export function verifyWithCode(email: string, code: string): Promise<unknown> {
  return api('POST', '/auth/verify-email', { email, code })
}

export function resendVerification(email: string): Promise<unknown> {
  return api('POST', '/auth/resend-verification', { email })
}

export function forgotPassword(email: string): Promise<unknown> {
  return api('POST', '/auth/forgot-password', { email })
}

export function resetPassword(token: string, password: string): Promise<unknown> {
  return api('POST', '/auth/reset-password', { token, password })
}

export function exportMyData(): Promise<unknown> {
  return api('GET', '/account/export')
}

export function deleteMyAccount(password: string): Promise<unknown> {
  return api('POST', '/account/delete', { password })
}
