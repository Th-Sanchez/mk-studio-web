export interface RegisterServiceWorkerOptions {
  isProd?: boolean
  nav?: Navigator
  win?: Window
}

export function registerServiceWorker(options?: RegisterServiceWorkerOptions): void {
  const isProd = options?.isProd ?? import.meta.env.PROD
  const nav = options?.nav ?? (typeof navigator !== 'undefined' ? navigator : undefined)
  const win = options?.win ?? (typeof window !== 'undefined' ? window : undefined)

  if (!isProd || !nav || !win || !('serviceWorker' in nav)) {
    return
  }

  const register = () => {
    nav.serviceWorker.register('/sw.js').catch(() => undefined)
  }

  if (typeof document !== 'undefined' && document.readyState === 'complete') {
    register()
    return
  }

  win.addEventListener('load', register, { once: true })
}
