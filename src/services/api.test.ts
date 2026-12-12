import { describe, expect, it, vi } from 'vitest'
import {
  ApiError,
  UNAUTHORIZED_EVENT,
  apiRequest,
  formatRateLimitMessage,
  getAccessToken,
  getValidAccessToken,
  parseRetryAfterSeconds,
  setAccessToken,
} from './api'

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
