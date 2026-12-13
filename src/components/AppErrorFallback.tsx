import { AlertTriangle, RotateCcw } from 'lucide-react'

interface AppErrorFallbackProps {
  onReset: () => void
}

export function AppErrorFallback({ onReset }: AppErrorFallbackProps) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-mk-alabaster px-4 py-10 dark:bg-black">
      <div
        role="alert"
        className="w-full max-w-md rounded-[4px] border border-mk-hairline bg-white p-7 text-center shadow-xs dark:border-white/12 dark:bg-mk-charcoal"
      >
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-rose-50 text-rose-700 dark:bg-rose-950/50 dark:text-rose-300">
          <AlertTriangle className="h-6 w-6" aria-hidden="true" />
        </div>

        <p className="mt-4 text-[10px] font-bold uppercase tracking-[0.22em] text-mk-gold-text dark:text-mk-gold">
          MK STUDIO
        </p>
        <h1 className="mt-1 font-serif text-2xl font-semibold text-black dark:text-mk-ivory">
          Algo deu errado
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-mk-stone dark:text-mk-stone-dark">
          Ocorreu um erro inesperado na interface. Tente novamente ou recarregue a página.
        </p>

        <div className="mt-6 flex flex-col gap-2.5 sm:flex-row sm:justify-center">
          <button
            type="button"
            onClick={onReset}
            className="inline-flex items-center justify-center gap-2 rounded-[4px] bg-mk-gold px-4 py-2.5 text-xs font-bold uppercase tracking-[0.14em] text-black transition hover:bg-mk-gold-hover"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Tentar novamente</span>
          </button>

          <button
            type="button"
            onClick={() => window.location.reload()}
            className="inline-flex items-center justify-center rounded-[4px] border border-mk-hairline bg-white px-4 py-2.5 text-xs font-bold uppercase tracking-[0.14em] text-black transition hover:border-black dark:border-white/15 dark:bg-mk-elevated dark:text-mk-ivory dark:hover:border-mk-gold"
          >
            Recarregar página
          </button>
        </div>
      </div>
    </div>
  )
}
