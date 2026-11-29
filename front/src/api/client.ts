import { ref } from 'vue'

const KEY = 'admin-token'

function readToken(): string | null {
  try {
    return sessionStorage.getItem(KEY)
  } catch {
    return null
  }
}

/** Admin token, kept for the browser session only. */
export const token = ref<string | null>(readToken())

export function setToken(value: string | null): void {
  token.value = value
  try {
    if (value) sessionStorage.setItem(KEY, value)
    else sessionStorage.removeItem(KEY)
  } catch {
    /* storage blocked: the token still lives in memory */
  }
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

export async function api<T>(
  method: string,
  path: string,
  body?: unknown,
  extraHeaders?: Record<string, string>,
): Promise<T> {
  const headers: Record<string, string> = { ...extraHeaders }
  if (token.value) headers.Authorization = `Bearer ${token.value}`

  let payload: BodyInit | undefined
  if (body instanceof FormData) {
    payload = body
  } else if (body !== undefined) {
    headers['Content-Type'] = 'application/json'
    payload = JSON.stringify(body)
  }

  let res: Response
  try {
    res = await fetch(`/api${path}`, { method, headers, body: payload })
  } catch {
    throw new ApiError('Cannot reach the server. Is it running?', 0)
  }

  let json: Envelope | null = null
  try {
    json = (await res.json()) as Envelope
  } catch {
    /* not JSON */
  }

  if (!res.ok || !json?.success) {
    if (res.status === 401 && token.value && path !== '/auth/login') setToken(null)
    throw new ApiError(json?.message ?? `Request failed (${res.status})`, res.status)
  }
  return json.data as T
}
