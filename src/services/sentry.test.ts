import * as Sentry from '@sentry/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { initSentry, sanitizeSentryEvent } from './sentry'

vi.mock('@sentry/react', () => ({
  init: vi.fn(),
}))

describe('sentry service', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('não inicializa Sentry quando DSN está vazio', () => {
    const initialized = initSentry({ dsn: '   ' })

    expect(initialized).toBe(false)
    expect(Sentry.init).not.toHaveBeenCalled()
  })

  it('inicializa Sentry com dataCollection desabilitando PII quando DSN é informado', () => {
    const initialized = initSentry({
      dsn: 'https://publicKey@o123.ingest.us.sentry.io/456',
      environment: 'production',
      tracesSampleRate: 0.2,
    })

    expect(initialized).toBe(true)
    expect(Sentry.init).toHaveBeenCalledWith(
      expect.objectContaining({
        dsn: 'https://publicKey@o123.ingest.us.sentry.io/456',
        environment: 'production',
        dataCollection: {
          userInfo: false,
          cookies: false,
          httpHeaders: false,
          httpBodies: [],
          urlQueryParams: false,
        },
        tracesSampleRate: 0.2,
        beforeSend: expect.any(Function),
      }),
    )
  })

  it('remove dados pessoais, headers sensíveis e query strings de breadcrumbs', () => {
    const rawEvent = {
      user: { email: 'personal@mkstudio.com', ip_address: '203.0.113.10' },
      request: {
        data: { fullName: 'Maria Silva', phone: '11987654321' },
        cookies: { session: 'secret' },
        query_string: 'search=Maria&token=abc',
        headers: {
          Authorization: 'Bearer secret-token',
          Cookie: 'session=secret',
          'X-Request-Id': 'req-456',
        },
      },
      breadcrumbs: [
        {
          category: 'fetch',
          data: {
            url: 'https://api.mkstudio.com/api/admin/students?search=Maria&page=0',
            method: 'GET',
          },
        },
        {
          category: 'ui.click',
          message: 'button.salvar',
        },
      ],
    } as unknown as Sentry.ErrorEvent

    const sanitized = sanitizeSentryEvent(rawEvent)

    expect(sanitized.user).toBeUndefined()
    expect(sanitized.request?.data).toBeUndefined()
    expect(sanitized.request?.cookies).toBeUndefined()
    expect(sanitized.request?.query_string).toBeUndefined()
    expect(sanitized.request?.headers).toEqual({ 'X-Request-Id': 'req-456' })
    expect(sanitized.breadcrumbs?.[0]?.data?.url).toBe(
      'https://api.mkstudio.com/api/admin/students',
    )
    expect(sanitized.breadcrumbs?.[1]).toEqual({
      category: 'ui.click',
      message: 'button.salvar',
    })
  })
})
