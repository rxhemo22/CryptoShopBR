import { computed, reactive } from 'vue'
import { api, ApiError, setAccessToken, setRefresher } from '@/api/client'
import type { AuthUser } from '@/data/accountApi'

interface SessionResponse {
  accessToken: string
  expiresIn: number
  user: AuthUser
}

// Not a secret: it only tells us "this browser signed in before", so first-time visitors
// skip the refresh call (and a cold-start wait on the free server).
const HINT = 'tca.session'

export const auth = reactive({
  user: null as AuthUser | null,
  status: 'idle' as 'idle' | 'restoring' | 'ready',
})

export const isLoggedIn = computed(() => auth.user !== null)
export const isAdmin = computed(() => auth.user?.role === 'admin')

function hasHint(): boolean {
  try {
    return localStorage.getItem(HINT) === '1'
  } catch {
    return false
  }
}

function setHint(on: boolean): void {
  try {
    if (on) localStorage.setItem(HINT, '1')
    else localStorage.removeItem(HINT)
  } catch {
    /* storage blocked: the user just has to log in again after a reload */
  }
}

function applySession(s: SessionResponse): void {
  setAccessToken(s.accessToken)
  auth.user = s.user
  setHint(true)
}

/** Forgets the session in this browser (the server side is ended by logout or expiry). */
export function clearSession(): void {
  setAccessToken(null)
  auth.user = null
  setHint(false)
}

let inflight: Promise<boolean> | null = null

/** One refresh at a time, so parallel requests never race each other for the same cookie. */
export function refreshSession(): Promise<boolean> {
  inflight ??= (async () => {
    try {
      applySession(await api<SessionResponse>('POST', '/auth/refresh'))
      return true
    } catch (e) {
      if (e instanceof ApiError && e.status === 401) clearSession()
      return false
    } finally {
      inflight = null
    }
  })()
  return inflight
}

setRefresher(refreshSession)

let restoring: Promise<void> | null = null

/** Restores the login after a page load. Safe to call many times. */
export function ensureSession(): Promise<void> {
  restoring ??= (async () => {
    if (!hasHint()) {
      auth.status = 'ready'
      return
    }
    auth.status = 'restoring'
    await refreshSession()
    auth.status = 'ready'
  })()
  return restoring
}

/** Customer login. Admin accounts are refused here and use loginAdmin. */
export async function login(email: string, password: string): Promise<void> {
  applySession(await api<SessionResponse>('POST', '/auth/login', { email, password }))
}

/** Admin login. Customer accounts are refused here. */
export async function loginAdmin(email: string, password: string): Promise<void> {
  applySession(await api<SessionResponse>('POST', '/auth/admin-login', { email, password }))
}

export async function logout(): Promise<void> {
  try {
    await api('POST', '/auth/logout')
  } catch {
    /* even if the server is unreachable, this browser forgets the session */
  }
  clearSession()
}
