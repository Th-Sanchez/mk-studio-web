import * as Sentry from '@sentry/react'

const SENSITIVE_HEADER_KEYS = new Set(['authorization', 'cookie', 'set-cookie'])

export function sanitizeSentryEvent(event: Sentry.ErrorEvent): Sentry.ErrorEvent {
  delete event.user

  if (event.request) {
    delete event.request.data
    delete event.request.cookies
    delete event.request.query_string

    if (event.request.headers) {
      const sanitizedHeaders: Record<string, string> = {}
      for (const [key, value] of Object.entries(event.request.headers)) {
        if (!SENSITIVE_HEADER_KEYS.has(key.toLowerCase())) {
          sanitizedHeaders[key] = value
        }
      }
      event.request.headers = sanitizedHeaders
    }
  }

  if (Array.isArray(event.breadcrumbs)) {
    event.breadcrumbs = event.breadcrumbs.map((breadcrumb) => {
      if (
        (breadcrumb.category === 'fetch' || breadcrumb.category === 'xhr') &&
        typeof breadcrumb.data?.url === 'string' &&
        breadcrumb.data.url.includes('?')
      ) {
        return {
          ...breadcrumb,
          data: {
            ...breadcrumb.data,
            url: breadcrumb.data.url.split('?')[0],
          },
        }
      }
      return breadcrumb
    })
  }

  return event
}

export interface InitSentryOverrides {
  dsn?: string
  environment?: string
  tracesSampleRate?: number
}

export function initSentry(overrides?: InitSentryOverrides): boolean {
  const dsn = (overrides?.dsn ?? import.meta.env.VITE_SENTRY_DSN ?? '').trim()
  if (!dsn) {
    return false
  }

  const environment = (
    overrides?.environment ??
    import.meta.env.VITE_SENTRY_ENVIRONMENT ??
    (import.meta.env.PROD ? 'production' : 'development')
  ).trim()

  const rawRate =
    overrides?.tracesSampleRate ?? Number(import.meta.env.VITE_SENTRY_TRACES_SAMPLE_RATE ?? 0)
  const tracesSampleRate = Number.isFinite(rawRate) ? Math.max(0, Math.min(1, rawRate)) : 0

  Sentry.init({
    dsn,
    environment,
    dataCollection: {
      userInfo: false,
      cookies: false,
      httpHeaders: false,
      httpBodies: [],
      urlQueryParams: false,
    },
    tracesSampleRate,
    beforeSend: (event) => sanitizeSentryEvent(event),
  })

  return true
}
