import { AlertTriangle, RotateCcw } from 'lucide-react'

interface AppErrorFallbackProps {
  onReset: () => void
}

export function AppErrorFallback({ onReset }: AppErrorFallbackProps) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-mk-paper px-4 py-10 dark:bg-mk-dark-bg">
      <div
        role="alert"
        className="w-full max-w-md rounded-xl border border-mk-rule bg-white p-7 text-center dark:border-mk-dark-rule dark:bg-mk-dark-surface"
      >
        <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full border border-rose-200 bg-rose-50 text-mk-crimson dark:border-rose-900/60 dark:bg-rose-950/50 dark:text-rose-300">
          <AlertTriangle className="h-5 w-5" aria-hidden="true" />
        </div>

        <p className="mt-4 font-mono text-[11px] font-medium tracking-[0.16em] text-mk-muted dark:text-mk-dark-muted">
          MK STUDIO
        </p>
        <div className="mx-auto mt-2 h-[2px] w-8 bg-mk-gold" />
        <h1 className="mt-3 font-display text-2xl font-medium text-mk-ink dark:text-mk-ivory">
          Algo deu errado
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-mk-muted dark:text-mk-dark-muted">
          Ocorreu um erro inesperado na interface. Tente novamente ou recarregue a página.
        </p>

        <div className="mt-6 flex flex-col gap-2.5 sm:flex-row sm:justify-center">
          <button
            type="button"
            onClick={onReset}
            className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-mk-ink px-4 text-sm font-medium text-white transition hover:bg-mk-ink/90 dark:bg-mk-ivory dark:text-mk-ink dark:hover:bg-white"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Tentar novamente</span>
          </button>

          <button
            type="button"
            onClick={() => window.location.reload()}
            className="inline-flex h-10 items-center justify-center rounded-lg border border-mk-input bg-white px-4 text-sm font-medium text-mk-ink transition hover:bg-mk-surface dark:border-mk-dark-rule dark:bg-mk-dark-elevated dark:text-mk-ivory dark:hover:border-white/25"
          >
            Recarregar página
          </button>
        </div>
      </div>
    </div>
  )
}
