const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL?.replace(/\/$/, '') || 'http://localhost:8080/api'

/** Concatena base URL e path evitando duplicação do sufixo `/api`. */
export function buildApiUrl(path: string, baseUrl: string = API_BASE_URL): string {
  const normalizedBase = baseUrl.replace(/\/+$/, '')
  let normalizedPath = path.startsWith('/') ? path : `/${path}`
  if (
    normalizedBase.endsWith('/api') &&
    (normalizedPath === '/api' || normalizedPath.startsWith('/api/'))
  ) {
    normalizedPath = normalizedPath.slice(4) || '/'
  }
  return `${normalizedBase}${normalizedPath}`
}

const TOKEN_STORAGE_KEY = 'mk_studio_access_token'

export function getAccessToken(): string | null {
  return localStorage.getItem(TOKEN_STORAGE_KEY)
}

export function setAccessToken(token: string): void {
  localStorage.setItem(TOKEN_STORAGE_KEY, token)
}

export function clearAccessToken(): void {
  localStorage.removeItem(TOKEN_STORAGE_KEY)
}

/** Evento disparado quando uma chamada autenticada recebe 401 (token inválido/expirado). */
export const UNAUTHORIZED_EVENT = 'mk-studio:unauthorized'

/** Margem para considerar o token expirado um pouco antes do `exp` real. */
const EXPIRATION_SKEW_SECONDS = 30

function decodeTokenExpiration(token: string): number | null {
  try {
    const payload = token.split('.')[1]
    if (!payload) return null
    const base64 = payload.replace(/-/g, '+').replace(/_/g, '/')
    const padded = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), '=')
    const claims = JSON.parse(atob(padded)) as { exp?: unknown }
    return typeof claims.exp === 'number' ? claims.exp : null
  } catch {
    return null
  }
}

/** Retorna o token apenas se existir e ainda não tiver expirado; caso contrário, limpa-o. */
export function getValidAccessToken(): string | null {
  const token = getAccessToken()
  if (!token) return null
  const exp = decodeTokenExpiration(token)
  if (exp === null || exp - EXPIRATION_SKEW_SECONDS <= Date.now() / 1000) {
    clearAccessToken()
    return null
  }
  return token
}

export interface ApiErrorPayload {
  timestamp?: string
  status: number
  error?: string
  message: string
  fieldErrors?: Record<string, string>
  retryAfterSeconds?: number
}

export class ApiError extends Error {
  status: number
  fieldErrors?: Record<string, string>
  retryAfterSeconds?: number

  constructor(payload: ApiErrorPayload) {
    super(payload.message || 'Erro inesperado ao comunicar com o servidor.')
    this.status = payload.status
    this.fieldErrors = payload.fieldErrors
    this.retryAfterSeconds = payload.retryAfterSeconds
  }
}

export function parseRetryAfterSeconds(headerValue: string | null): number | undefined {
  if (!headerValue) return undefined
  const trimmed = headerValue.trim()
  if (!trimmed) return undefined

  if (/^\d+$/.test(trimmed)) {
    const seconds = Number.parseInt(trimmed, 10)
    return seconds > 0 ? seconds : undefined
  }

  const timestamp = Date.parse(trimmed)
  if (!Number.isFinite(timestamp)) return undefined
  const diffSeconds = Math.ceil((timestamp - Date.now()) / 1000)
  return diffSeconds > 0 ? diffSeconds : undefined
}

export function formatRateLimitMessage(retryAfterSeconds?: number): string {
  if (!retryAfterSeconds || retryAfterSeconds <= 0) {
    return 'Muitas tentativas em pouco tempo. Aguarde alguns minutos e tente novamente.'
  }
  if (retryAfterSeconds < 60) {
    return `Muitas tentativas em pouco tempo. Tente novamente em ${retryAfterSeconds} ${retryAfterSeconds === 1 ? 'segundo' : 'segundos'}.`
  }
  const minutes = Math.ceil(retryAfterSeconds / 60)
  return `Muitas tentativas em pouco tempo. Tente novamente em ${minutes} ${minutes === 1 ? 'minuto' : 'minutos'}.`
}

export async function apiRequest<T>(
  path: string,
  options: RequestInit = {},
  authenticated = false,
): Promise<T> {
  const headers = new Headers(options.headers)
  if (!headers.has('Content-Type') && options.body) {
    headers.set('Content-Type', 'application/json')
  }

  if (authenticated) {
    const token = getAccessToken()
    if (token) {
      headers.set('Authorization', `Bearer ${token}`)
    }
  }

  const response = await fetch(buildApiUrl(path), {
    ...options,
    headers,
  })

  if (response.status === 204) {
    return undefined as T
  }

  const isJson = response.headers.get('content-type')?.includes('application/json')
  const data = isJson ? await response.json() : null

  if (!response.ok) {
    if (authenticated && response.status === 401) {
      window.dispatchEvent(new Event(UNAUTHORIZED_EVENT))
    }
    const retryAfterSeconds =
      response.status === 429
        ? parseRetryAfterSeconds(response.headers.get('Retry-After'))
        : undefined
    const message =
      response.status === 429
        ? retryAfterSeconds !== undefined
          ? formatRateLimitMessage(retryAfterSeconds)
          : data?.message || formatRateLimitMessage()
        : data?.message || `Erro HTTP ${response.status}`
    throw new ApiError({
      status: response.status,
      message,
      fieldErrors: data?.fieldErrors,
      retryAfterSeconds,
    })
  }

  return data as T
}

export interface BlobResponse {
  blob: Blob
  filename: string | null
}

export function parseContentDispositionFilename(headerValue: string | null): string | null {
  if (!headerValue) return null

  const utf8Match = /filename\*\s*=\s*UTF-8''([^;]+)/i.exec(headerValue)
  if (utf8Match?.[1]) {
    try {
      return decodeURIComponent(utf8Match[1].trim().replace(/^"|"$/g, ''))
    } catch {
      return utf8Match[1].trim().replace(/^"|"$/g, '')
    }
  }

  const asciiMatch = /filename\s*=\s*"?([^";]+)"?/i.exec(headerValue)
  return asciiMatch?.[1] ? asciiMatch[1].trim() : null
}

export async function apiRequestBlob(
  path: string,
  options: RequestInit = {},
  authenticated = false,
): Promise<BlobResponse> {
  const headers = new Headers(options.headers)
  if (authenticated) {
    const token = getAccessToken()
    if (token) {
      headers.set('Authorization', `Bearer ${token}`)
    }
  }

  const response = await fetch(buildApiUrl(path), {
    ...options,
    headers,
  })

  if (!response.ok) {
    if (authenticated && response.status === 401) {
      window.dispatchEvent(new Event(UNAUTHORIZED_EVENT))
    }
    const isJson = response.headers.get('content-type')?.includes('application/json')
    const data = isJson ? await response.json() : null
    const retryAfterSeconds =
      response.status === 429
        ? parseRetryAfterSeconds(response.headers.get('Retry-After'))
        : undefined
    const message =
      response.status === 429
        ? retryAfterSeconds !== undefined
          ? formatRateLimitMessage(retryAfterSeconds)
          : data?.message || formatRateLimitMessage()
        : data?.message || `Erro HTTP ${response.status}`
    throw new ApiError({
      status: response.status,
      message,
      fieldErrors: data?.fieldErrors,
      retryAfterSeconds,
    })
  }

  return {
    blob: await response.blob(),
    filename: parseContentDispositionFilename(response.headers.get('Content-Disposition')),
  }
}

export interface HealthResponse {
  status: string
  service?: string
  timestamp?: string
}

export function checkApiHealth(): Promise<HealthResponse> {
  return apiRequest<HealthResponse>('/health')
}
