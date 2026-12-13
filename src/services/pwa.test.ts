import { describe, expect, it, vi } from 'vitest'
import { registerServiceWorker } from './pwa'

describe('registerServiceWorker', () => {
  it('não registra service worker fora de produção', () => {
    const register = vi.fn().mockResolvedValue(undefined)
    const nav = { serviceWorker: { register } } as unknown as Navigator

    registerServiceWorker({ isProd: false, nav, win: window })

    expect(register).not.toHaveBeenCalled()
  })

  it('registra /sw.js em produção quando serviceWorker está disponível', () => {
    const register = vi.fn().mockResolvedValue(undefined)
    const nav = { serviceWorker: { register } } as unknown as Navigator

    registerServiceWorker({ isProd: true, nav, win: window })

    expect(register).toHaveBeenCalledWith('/sw.js')
  })
})
