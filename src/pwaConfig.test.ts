import { existsSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

interface WebManifest {
  id?: string
  name: string
  short_name: string
  start_url: string
  display: string
  icons: Array<{
    src: string
    sizes: string
    type: string
    purpose?: string
  }>
}

interface VercelHeaderRule {
  source: string
  headers: Array<{ key: string; value: string }>
}

const projectRoot = resolve(import.meta.dirname, '..')
const PNG_SIGNATURE = [0x89, 0x50, 0x4e, 0x47]

function assertValidPng(relativePublicPath: string) {
  const filePath = resolve(projectRoot, 'public', relativePublicPath.replace(/^\//, ''))
  expect(existsSync(filePath)).toBe(true)
  const bytes = readFileSync(filePath)
  expect(Array.from(bytes.subarray(0, 4))).toEqual(PNG_SIGNATURE)
}

describe('PWA configuration', () => {
  it('configura manifest.webmanifest com start_url do painel e ícones PNG válidos', () => {
    const raw = readFileSync(resolve(projectRoot, 'public/manifest.webmanifest'), 'utf8')
    const manifest = JSON.parse(raw) as WebManifest

    expect(manifest.id).toBe('/painel')
    expect(manifest.start_url).toBe('/painel')
    expect(manifest.display).toBe('standalone')
    expect(manifest.icons.length).toBeGreaterThanOrEqual(3)

    for (const icon of manifest.icons) {
      expect(icon.type).toBe('image/png')
      assertValidPng(icon.src)
    }
    assertValidPng('/icons/apple-touch-icon.png')
    expect(existsSync(resolve(projectRoot, 'public/icons/icon.svg'))).toBe(true)
    expect(existsSync(resolve(projectRoot, 'public/icons/icon-maskable.svg'))).toBe(true)
  })

  it('referencia manifesto, apple-touch-icon e theme-color em index.html', () => {
    const html = readFileSync(resolve(projectRoot, 'index.html'), 'utf8')
    expect(html).toContain('<link rel="manifest" href="/manifest.webmanifest" />')
    expect(html).toContain('<link rel="apple-touch-icon" href="/icons/apple-touch-icon.png" />')
    expect(html).toContain('<link rel="icon" type="image/svg+xml" href="/icons/icon.svg" />')
    expect(html).toContain('<meta name="theme-color" content="#000000" />')
  })

  it('evita cache de respostas da API no service worker por conformidade LGPD', () => {
    const sw = readFileSync(resolve(projectRoot, 'public/sw.js'), 'utf8')
    expect(sw).toContain("url.pathname.startsWith('/api/')")
    expect(sw).toContain('caches.delete')
  })

  it('configura headers de manifest e service worker sem cache no vercel.json', () => {
    const raw = readFileSync(resolve(projectRoot, 'vercel.json'), 'utf8')
    const config = JSON.parse(raw) as { headers: VercelHeaderRule[] }

    const catchAll = config.headers.find((h) => h.source === '/(.*)')
    const csp = catchAll?.headers.find((h) => h.key === 'Content-Security-Policy')?.value
    expect(csp).toContain("manifest-src 'self'")
    expect(csp).toContain("worker-src 'self'")

    const swRule = config.headers.find((h) => h.source === '/sw.js')
    expect(swRule?.headers).toContainEqual({
      key: 'Cache-Control',
      value: 'no-cache, no-store, must-revalidate',
    })

    const manifestRule = config.headers.find((h) => h.source === '/manifest.webmanifest')
    expect(manifestRule?.headers).toContainEqual({
      key: 'Content-Type',
      value: 'application/manifest+json; charset=utf-8',
    })
  })
})
