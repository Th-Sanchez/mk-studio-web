import { useEffect } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, KeyRound, Lock } from 'lucide-react'
import { ThemeToggle } from '../components/ThemeToggle'
import { checkApiHealth } from '../services/api'

export function HomePage() {
  useEffect(() => {
    checkApiHealth().catch(() => undefined)
  }, [])

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-mk-paper px-4 py-10 transition-colors dark:bg-mk-dark-bg">
      <div className="relative w-full max-w-md rounded-2xl border border-mk-rule bg-white p-7 sm:p-10 dark:border-mk-dark-rule dark:bg-mk-dark-surface">
        <div className="absolute right-4 top-4">
          <ThemeToggle />
        </div>

        <div className="pt-2 text-center">
          <p className="text-xs font-medium text-mk-muted dark:text-mk-dark-muted">
            Personal training exclusivo
          </p>

          <h1 className="mt-3 font-display text-3xl font-medium tracking-tight text-mk-ink sm:text-4xl dark:text-mk-ivory">
            MK STUDIO
          </h1>

          <div className="mx-auto my-4 h-[2px] w-10 bg-mk-gold" />

          <p className="text-sm font-medium text-mk-ink dark:text-mk-ivory">
            Anamnese online{' '}
            <span className="font-normal text-mk-muted dark:text-mk-dark-muted">
              &amp; gestão de alunos
            </span>
          </p>
        </div>

        <p className="mt-5 text-center text-sm leading-relaxed text-mk-muted dark:text-mk-dark-muted">
          Preencha sua ficha de anamnese online para agilizarmos sua avaliação personalizada e
          garantirmos um atendimento seguro e sob medida.
        </p>

        <div className="mt-8 space-y-2.5">
          <Link
            to="/cadastro"
            className="flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-mk-ink px-5 text-sm font-medium text-white transition hover:bg-mk-ink/90 dark:bg-mk-ivory dark:text-mk-ink dark:hover:bg-white"
          >
            <span>Preencher Anamnese (Sou Aluno)</span>
            <ArrowRight className="h-4 w-4 text-mk-gold" aria-hidden="true" />
          </Link>

          <Link
            to="/aluno/acesso"
            className="flex h-11 w-full items-center justify-center gap-2 rounded-lg border border-mk-input bg-white px-5 text-sm font-medium text-mk-ink transition hover:bg-mk-surface dark:border-mk-dark-rule dark:bg-transparent dark:text-mk-ivory dark:hover:bg-mk-dark-elevated"
          >
            <KeyRound className="h-3.5 w-3.5 text-mk-gold-text dark:text-mk-gold" aria-hidden="true" />
            <span>Acessar Área do Aluno</span>
          </Link>

          <Link
            to="/login"
            className="flex h-11 w-full items-center justify-center gap-2 rounded-lg border border-mk-input bg-white px-5 text-sm font-medium text-mk-ink transition hover:bg-mk-surface dark:border-mk-dark-rule dark:bg-transparent dark:text-mk-ivory dark:hover:bg-mk-dark-elevated"
          >
            <Lock className="h-3.5 w-3.5 text-mk-muted dark:text-mk-dark-muted" aria-hidden="true" />
            <span>Acessar Painel do Personal</span>
          </Link>
        </div>

        <div className="mt-8 border-t border-mk-rule pt-5 dark:border-mk-dark-rule">
          <p className="text-center font-mono text-[11px] tracking-[0.06em] text-mk-muted dark:text-mk-dark-muted">
            MK STUDIO · Piracaia — SP
          </p>
        </div>
      </div>
    </div>
  )
}
