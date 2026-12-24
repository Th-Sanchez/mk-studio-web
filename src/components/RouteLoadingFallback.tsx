export function RouteLoadingFallback() {
  return (
    <div
      role="status"
      aria-live="polite"
      className="flex min-h-screen flex-col items-center justify-center bg-mk-paper px-4 text-mk-ink transition-colors dark:bg-mk-dark-bg dark:text-mk-ivory"
    >
      <div className="flex flex-col items-center">
        <p className="font-display text-sm font-semibold tracking-[0.08em] text-mk-ink dark:text-mk-ivory">
          MK STUDIO
        </p>
        <div className="mt-2 h-[2px] w-10 bg-mk-gold" aria-hidden="true" />
        <div
          className="mt-5 h-5 w-5 animate-spin rounded-full border-2 border-mk-rule border-t-mk-gold dark:border-mk-dark-rule dark:border-t-mk-gold"
          aria-hidden="true"
        />
        <p className="mt-3 text-xs text-mk-muted dark:text-mk-dark-muted">Carregando...</p>
      </div>
    </div>
  )
}
