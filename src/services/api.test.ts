import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  ApiError,
  UNAUTHORIZED_EVENT,
  apiRequest,
  apiRequestBlob,
  buildApiUrl,
  formatRateLimitMessage,
  getAccessToken,
  getValidAccessToken,
  parseContentDispositionFilename,
  parseRetryAfterSeconds,
  setAccessToken,
} from './api'
import { fetchMonthlyBilling } from './billingService'
import { listTrainingSessions } from './scheduleService'
import { listTeamUsers } from './userService'

afterEach(() => {
  vi.restoreAllMocks()
})

function makeJwt(expSeconds: number): string {
  const header = btoa(JSON.stringify({ alg: 'HS256', typ: 'JWT' }))
  const payload = btoa(JSON.stringify({ sub: 'user-1', exp: expSeconds }))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '')
  return `${header}.${payload}.signature`
}

describe('parseRetryAfterSeconds', () => {
  it('converte inteiro positivo em segundos', () => {
    expect(parseRetryAfterSeconds('120')).toBe(120)
    expect(parseRetryAfterSeconds('  45  ')).toBe(45)
  })

  it('retorna undefined para valores nulos, inválidos ou não positivos', () => {
    expect(parseRetryAfterSeconds(null)).toBeUndefined()
    expect(parseRetryAfterSeconds('')).toBeUndefined()
    expect(parseRetryAfterSeconds('0')).toBeUndefined()
    expect(parseRetryAfterSeconds('-5')).toBeUndefined()
    expect(parseRetryAfterSeconds('abc')).toBeUndefined()
  })

  it('converte data HTTP futura em segundos positivos', () => {
    const future = new Date(Date.now() + 90_000).toUTCString()
    const seconds = parseRetryAfterSeconds(future)
    expect(seconds).toBeDefined()
    expect(seconds!).toBeGreaterThan(80)
    expect(seconds!).toBeLessThanOrEqual(91)
  })
})

describe('formatRateLimitMessage', () => {
  it('exibe segundos quando abaixo de 1 minuto', () => {
    expect(formatRateLimitMessage(1)).toContain('1 segundo.')
    expect(formatRateLimitMessage(45)).toContain('45 segundos.')
  })

  it('arredonda para cima em minutos quando >= 60 segundos', () => {
    expect(formatRateLimitMessage(60)).toContain('1 minuto.')
    expect(formatRateLimitMessage(180)).toContain('3 minutos.')
    expect(formatRateLimitMessage(61)).toContain('2 minutos.')
  })

  it('retorna mensagem genérica quando retryAfter está ausente', () => {
    expect(formatRateLimitMessage()).toBe(
      'Muitas tentativas em pouco tempo. Aguarde alguns minutos e tente novamente.',
    )
    expect(formatRateLimitMessage(0)).toBe(
      'Muitas tentativas em pouco tempo. Aguarde alguns minutos e tente novamente.',
    )
  })
})

describe('getValidAccessToken', () => {
  it('retorna o token quando exp está no futuro', () => {
    const token = makeJwt(Math.floor(Date.now() / 1000) + 3600)
    setAccessToken(token)
    expect(getValidAccessToken()).toBe(token)
  })

  it('limpa e retorna null quando o token está expirado ou malformado', () => {
    const expired = makeJwt(Math.floor(Date.now() / 1000) - 10)
    setAccessToken(expired)
    expect(getValidAccessToken()).toBeNull()
    expect(getAccessToken()).toBeNull()

    setAccessToken('token-invalido')
    expect(getValidAccessToken()).toBeNull()
    expect(getAccessToken()).toBeNull()
  })
})

describe('apiRequest', () => {
  it('dispara UNAUTHORIZED_EVENT em 401 autenticado e lança ApiError', async () => {
    const listener = vi.fn()
    window.addEventListener(UNAUTHORIZED_EVENT, listener)

    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(JSON.stringify({ status: 401, message: 'Não autorizado' }), {
        status: 401,
        headers: { 'Content-Type': 'application/json' },
      }),
    )

    await expect(apiRequest('/admin/students', {}, true)).rejects.toMatchObject({
      status: 401,
      message: 'Não autorizado',
    })
    expect(listener).toHaveBeenCalledTimes(1)

    window.removeEventListener(UNAUTHORIZED_EVENT, listener)
  })

  it('interpreta Retry-After em respostas 429', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(JSON.stringify({ status: 429, message: 'Too many requests' }), {
        status: 429,
        headers: {
          'Content-Type': 'application/json',
          'Retry-After': '180',
        },
      }),
    )

    try {
      await apiRequest('/auth/login', { method: 'POST', body: '{}' })
      expect.unreachable('Deveria lançar ApiError')
    } catch (err) {
      expect(err).toBeInstanceOf(ApiError)
      const apiErr = err as ApiError
      expect(apiErr.status).toBe(429)
      expect(apiErr.retryAfterSeconds).toBe(180)
      expect(apiErr.message).toContain('3 minutos')
    }
  })
})

describe('parseContentDispositionFilename', () => {
  it('extrai filename ASCII e UTF-8 do cabeçalho Content-Disposition', () => {
    expect(parseContentDispositionFilename('attachment; filename="anamnese-maria.pdf"')).toBe(
      'anamnese-maria.pdf',
    )
    expect(
      parseContentDispositionFilename(
        "attachment; filename=\"anamnese.pdf\"; filename*=UTF-8''anamnese-jo%C3%A3o.pdf",
      ),
    ).toBe('anamnese-joão.pdf')
    expect(parseContentDispositionFilename(null)).toBeNull()
  })
})

describe('apiRequestBlob', () => {
  it('retorna blob e filename quando a resposta é bem-sucedida', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response('%PDF-1.4', {
        status: 200,
        headers: {
          'Content-Type': 'application/pdf',
          'Content-Disposition': 'attachment; filename="anamnese-maria.pdf"',
        },
      }),
    )

    const result = await apiRequestBlob('/admin/students/123/pdf', {}, true)
    expect(result.filename).toBe('anamnese-maria.pdf')
    expect(result.blob.size).toBeGreaterThan(0)
  })

  it('dispara UNAUTHORIZED_EVENT em 401 autenticado', async () => {
    const listener = vi.fn()
    window.addEventListener(UNAUTHORIZED_EVENT, listener)

    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(JSON.stringify({ status: 401, message: 'Token expirado' }), {
        status: 401,
        headers: { 'Content-Type': 'application/json' },
      }),
    )

    await expect(apiRequestBlob('/admin/students/123/pdf', {}, true)).rejects.toMatchObject({
      status: 401,
    })
    expect(listener).toHaveBeenCalledTimes(1)

    window.removeEventListener(UNAUTHORIZED_EVENT, listener)
  })
})

describe('buildApiUrl', () => {
  it('concatena base e path sem duplicar o prefixo /api', () => {
    expect(buildApiUrl('/admin/users', 'http://localhost:8080/api')).toBe(
      'http://localhost:8080/api/admin/users',
    )
    expect(buildApiUrl('/api/admin/users', 'http://localhost:8080/api')).toBe(
      'http://localhost:8080/api/admin/users',
    )
    expect(buildApiUrl('/api/admin/users', 'https://api.example.com/api/')).toBe(
      'https://api.example.com/api/admin/users',
    )
    expect(buildApiUrl('admin/sessions', 'http://localhost:8080/api')).toBe(
      'http://localhost:8080/api/admin/sessions',
    )
  })

  it('envia requisições dos serviços de equipe, agenda e financeiro sem /api/api/', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockImplementation(
      async () =>
        new Response(JSON.stringify({}), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        }),
    )

    await listTeamUsers()
    await listTrainingSessions()
    await fetchMonthlyBilling()

    const calledUrls = fetchSpy.mock.calls.map(([input]) => String(input))
    expect(calledUrls).toHaveLength(3)
    expect(calledUrls[0]).toMatch(/\/api\/admin\/users$/)
    expect(calledUrls[1]).toMatch(/\/api\/admin\/sessions$/)
    expect(calledUrls[2]).toMatch(/\/api\/admin\/payments$/)
    for (const url of calledUrls) {
      expect(url).not.toContain('/api/api/')
    }
  })
})
