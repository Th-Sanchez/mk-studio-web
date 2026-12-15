import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

interface VercelHeaderRule {
  source: string
  headers: Array<{ key: string; value: string }>
}

interface VercelConfig {
  ignoreCommand?: string
  headers?: VercelHeaderRule[]
  rewrites?: Array<{ source: string; destination: string }>
}

const projectRoot = resolve(import.meta.dirname, '..')

describe('Security headers configuration', () => {
  it('configura CSP, HSTS, nosniff, frame-options, referrer e permissions no vercel.json', () => {
    const raw = readFileSync(resolve(projectRoot, 'vercel.json'), 'utf8')
    const config = JSON.parse(raw) as VercelConfig

    expect(config.ignoreCommand).toContain('VERCEL_GIT_COMMIT_REF')
    expect(config.ignoreCommand).toContain('main')
    expect(config.rewrites).toContainEqual({
      source: '/api/:path*',
      destination: 'https://mk-studio-api.onrender.com/api/:path*',
    })
    expect(config.rewrites).toContainEqual({ source: '/(.*)', destination: '/index.html' })
    const apiRewriteIdx =
      config.rewrites?.findIndex((rule) => rule.source === '/api/:path*') ?? -1
    const spaRewriteIdx =
      config.rewrites?.findIndex((rule) => rule.source === '/(.*)') ?? -1
    expect(apiRewriteIdx).toBeGreaterThanOrEqual(0)
    expect(spaRewriteIdx).toBeGreaterThan(apiRewriteIdx)
    const catchAllRule = config.headers?.find((rule) => rule.source === '/(.*)')
    expect(catchAllRule).toBeDefined()

    const headerMap = new Map(catchAllRule!.headers.map((h) => [h.key, h.value]))
    expect(headerMap.get('Strict-Transport-Security')).toContain('max-age=63072000')
    expect(headerMap.get('Strict-Transport-Security')).toContain('includeSubDomains')
    expect(headerMap.get('X-Content-Type-Options')).toBe('nosniff')
    expect(headerMap.get('X-Frame-Options')).toBe('DENY')
    expect(headerMap.get('Referrer-Policy')).toBe('strict-origin-when-cross-origin')
    expect(headerMap.get('Permissions-Policy')).toContain('camera=()')

    const csp = headerMap.get('Content-Security-Policy')
    expect(csp).toBeDefined()
    expect(csp).toContain("script-src 'self'")
    expect(csp).not.toMatch(/script-src[^;]*unsafe-(inline|eval)/)
    expect(csp).toContain("object-src 'none'")
    expect(csp).toContain("frame-ancestors 'none'")
    expect(csp).toContain('img-src')
    expect(csp).toContain('data:')
    expect(csp).toContain('https://*.onrender.com')
    expect(csp).toContain('https://viacep.com.br')
    expect(csp).toContain('https://*.ingest.sentry.io')
  })

  it('remove script inline de index.html e referencia /theme-init.js para suportar script-src strict', () => {
    const html = readFileSync(resolve(projectRoot, 'index.html'), 'utf8')
    expect(html).toContain('<script src="/theme-init.js"></script>')
    expect(html).not.toMatch(/<script>\s*[^<]+<\/script>/)

    const themeInit = readFileSync(resolve(projectRoot, 'public/theme-init.js'), 'utf8')
    expect(themeInit).toContain('mk_studio_theme')
  })
})
