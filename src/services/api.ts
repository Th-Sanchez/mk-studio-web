const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL?.replace(/\/$/, '') || '/api'

export const LEGACY_TOKEN_STORAGE_KEY = 'mk_studio_access_token'
const CSRF_COOKIE_NAME = 'mk_csrf_token'
const CSRF_HEADER_NAME = 'X-XSRF-TOKEN'
const MUTATING_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE'])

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

export function clearLegacyAccessToken(): void {
  localStorage.removeItem(LEGACY_TOKEN_STORAGE_KEY)
}

/** Lê o token CSRF do cookie legível por JS (`mk_csrf_token`) para o padrão Double-Submit Cookie. */
export function getCsrfTokenFromCookie(): string | null {
  if (typeof document === 'undefined' || !document.cookie) {
    return null
  }
  const cookies = document.cookie.split(';')
  for (const rawCookie of cookies) {
    const idx = rawCookie.indexOf('=')
    if (idx <= 0) continue
    const name = rawCookie.slice(0, idx).trim()
    if (name !== CSRF_COOKIE_NAME) continue
    const rawValue = rawCookie.slice(idx + 1).trim()
    if (!rawValue) return null
    try {
      return decodeURIComponent(rawValue)
    } catch {
      return rawValue
    }
  }
  return null
}

/** Evento disparado quando uma chamada autenticada falha mesmo após tentativa de refresh. */
export const UNAUTHORIZED_EVENT = 'mk-studio:unauthorized'

/** Evento disparado quando uma chamada autenticada do Portal do Aluno falha mesmo após refresh. */
export const STUDENT_UNAUTHORIZED_EVENT = 'mk-studio:student-unauthorized'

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

let inFlightAdminRefresh: Promise<boolean> | null = null
let inFlightStudentRefresh: Promise<boolean> | null = null

function normalizeApiPath(path: string): string {
  return (path.startsWith('/') ? path : `/${path}`).replace(/^\/api(?=\/|$)/, '') || '/'
}

function isStudentPortalPath(path: string): boolean {
  const normalized = normalizeApiPath(path)
  return normalized === '/student' || normalized.startsWith('/student/')
}

function isAuthLifecyclePath(path: string): boolean {
  const normalized = normalizeApiPath(path)
  return (
    normalized === '/auth/login' ||
    normalized === '/auth/refresh' ||
    normalized === '/auth/logout' ||
    normalized === '/student/auth/request-otp' ||
    normalized === '/student/auth/verify-otp' ||
    normalized === '/student/auth/verify-magic-link' ||
    normalized === '/student/auth/refresh' ||
    normalized === '/student/auth/logout'
  )
}

async function tryRefreshSession(studentPortal: boolean): Promise<boolean> {
  const existing = studentPortal ? inFlightStudentRefresh : inFlightAdminRefresh
  if (existing) {
    return existing
  }

  const refreshUrl = studentPortal ? '/student/auth/refresh' : '/auth/refresh'
  const promise = (async () => {
    try {
      const headers = new Headers()
      const csrfToken = getCsrfTokenFromCookie()
      if (csrfToken) {
        headers.set(CSRF_HEADER_NAME, csrfToken)
      }
      const response = await fetch(buildApiUrl(refreshUrl), {
        method: 'POST',
        credentials: 'include',
        headers,
      })
      return response.ok
    } catch {
      return false
    } finally {
      if (studentPortal) {
        inFlightStudentRefresh = null
      } else {
        inFlightAdminRefresh = null
      }
    }
  })()

  if (studentPortal) {
    inFlightStudentRefresh = promise
  } else {
    inFlightAdminRefresh = promise
  }

  return promise
}

function buildRequestHeaders(options: RequestInit, withJsonContentType: boolean): Headers {
  const headers = new Headers(options.headers)
  const isFormData = typeof FormData !== 'undefined' && options.body instanceof FormData
  if (withJsonContentType && !isFormData && !headers.has('Content-Type') && options.body) {
    headers.set('Content-Type', 'application/json')
  }
  const method = (options.method ?? 'GET').toUpperCase()
  if (MUTATING_METHODS.has(method) && !headers.has(CSRF_HEADER_NAME)) {
    const csrfToken = getCsrfTokenFromCookie()
    if (csrfToken) {
      headers.set(CSRF_HEADER_NAME, csrfToken)
    }
  }
  return headers
}

async function parseErrorAndThrow(
  response: Response,
  authenticated: boolean,
  studentPortal: boolean,
): Promise<never> {
  if (authenticated && response.status === 401) {
    window.dispatchEvent(new Event(studentPortal ? STUDENT_UNAUTHORIZED_EVENT : UNAUTHORIZED_EVENT))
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

export async function apiRequest<T>(
  path: string,
  options: RequestInit = {},
  authenticated = false,
): Promise<T> {
  return executeApiRequest<T>(path, options, authenticated, false)
}

async function executeApiRequest<T>(
  path: string,
  options: RequestInit,
  authenticated: boolean,
  hasRetried: boolean,
): Promise<T> {
  const headers = buildRequestHeaders(options, true)

  const response = await fetch(buildApiUrl(path), {
    ...options,
    credentials: 'include',
    headers,
  })

  const studentPortal = isStudentPortalPath(path)

  if (authenticated && response.status === 401 && !hasRetried && !isAuthLifecyclePath(path)) {
    const refreshed = await tryRefreshSession(studentPortal)
    if (refreshed) {
      return executeApiRequest<T>(path, options, authenticated, true)
    }
  }

  if (response.status === 204) {
    return undefined as T
  }

  if (!response.ok) {
    await parseErrorAndThrow(response, authenticated, studentPortal)
  }

  const isJson = response.headers.get('content-type')?.includes('application/json')
  const data = isJson ? await response.json() : null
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
  return executeApiRequestBlob(path, options, authenticated, false)
}

async function executeApiRequestBlob(
  path: string,
  options: RequestInit,
  authenticated: boolean,
  hasRetried: boolean,
): Promise<BlobResponse> {
  const headers = buildRequestHeaders(options, false)

  const response = await fetch(buildApiUrl(path), {
    ...options,
    credentials: 'include',
    headers,
  })

  const studentPortal = isStudentPortalPath(path)

  if (authenticated && response.status === 401 && !hasRetried && !isAuthLifecyclePath(path)) {
    const refreshed = await tryRefreshSession(studentPortal)
    if (refreshed) {
      return executeApiRequestBlob(path, options, authenticated, true)
    }
  }

  if (!response.ok) {
    await parseErrorAndThrow(response, authenticated, studentPortal)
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
