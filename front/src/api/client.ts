import { ref } from 'vue'

/** Short-lived access token. Kept in memory only, never in storage. */
export const accessToken = ref<string | null>(null)

export function setAccessToken(value: string | null): void {
  accessToken.value = value
}

type Refresher = () => Promise<boolean>
let refresher: Refresher | null = null

/** The auth store registers its refresh function here (avoids a circular import). */
export function setRefresher(fn: Refresher): void {
  refresher = fn
}

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message)
    this.name = 'ApiError'
  }
}

export function errorMessage(e: unknown, fallback = 'Something went wrong.'): string {
  return e instanceof Error && e.message ? e.message : fallback
}

interface Envelope {
  success?: boolean
  data?: unknown
  message?: string
}

async function send(
  method: string,
  path: string,
  body: unknown,
  extraHeaders?: Record<string, string>,
): Promise<{ res: Response; json: Envelope | null }> {
  // The custom header is part of the server's CSRF protection: cross-site pages cannot add it.
  const headers: Record<string, string> = { 'X-Requested-With': 'tca-web', ...extraHeaders }
  if (accessToken.value) headers.Authorization = `Bearer ${accessToken.value}`

  let payload: BodyInit | undefined
  if (body instanceof FormData) {
    payload = body
  } else if (body !== undefined) {
    headers['Content-Type'] = 'application/json'
    payload = JSON.stringify(body)
  }

  let res: Response
  try {
    res = await fetch(`/api${path}`, { method, headers, body: payload, credentials: 'same-origin' })
  } catch {
    throw new ApiError('Cannot reach the server. Is it running?', 0)
  }

  let json: Envelope | null = null
  try {
    json = (await res.json()) as Envelope
  } catch {
    /* not JSON */
  }
  return { res, json }
}

export async function api<T>(
  method: string,
  path: string,
  body?: unknown,
  extraHeaders?: Record<string, string>,
): Promise<T> {
  let r = await send(method, path, body, extraHeaders)

  // Expired access token: refresh once and retry once. Auth routes themselves never trigger this,
  // so there is no way to loop.
  if (r.res.status === 401 && accessToken.value && refresher && !path.startsWith('/auth/')) {
    if (await refresher()) r = await send(method, path, body, extraHeaders)
  }

  if (!r.res.ok || !r.json?.success) {
    throw new ApiError(r.json?.message ?? `Request failed (${r.res.status})`, r.res.status)
  }
  return r.json.data as T
}
