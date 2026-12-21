import { useEffect, useState, type FormEvent } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { AlertCircle, ArrowLeft, CheckCircle2, Loader2, Lock } from 'lucide-react'
import { ThemeToggle } from '../components/ThemeToggle'
import { ApiError, checkApiHealth } from '../services/api'
import { loginAdmin } from '../services/authService'

export function LoginPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const locationState = location.state as {
    from?: string
    sessionExpired?: boolean
    notice?: string
  } | null
  const redirectTo = locationState?.from || '/painel'

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(
    locationState?.sessionExpired ? 'Sua sessão expirou. Entre novamente para continuar.' : null,
  )
  const [submitting, setSubmitting] = useState(false)
  const [slowWakeUp, setSlowWakeUp] = useState(false)

  useEffect(() => {
    checkApiHealth().catch(() => undefined)
  }, [])

  useEffect(() => {
    if (!submitting) return
    const timer = window.setTimeout(() => setSlowWakeUp(true), 4000)
    return () => window.clearTimeout(timer)
  }, [submitting])

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setError(null)
    setSlowWakeUp(false)
    setSubmitting(true)

    try {
      await loginAdmin(email.trim(), password)
      navigate(redirectTo, { replace: true })
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message)
      } else {
        setError('Não foi possível conectar ao servidor. Aguarde alguns segundos e tente novamente.')
      }
    } finally {
      setSubmitting(false)
      setSlowWakeUp(false)
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-mk-paper px-4 py-10 transition-colors dark:bg-mk-dark-bg">
      <div className="w-full max-w-md rounded-2xl border border-mk-rule bg-white p-7 sm:p-9 dark:border-mk-dark-rule dark:bg-mk-dark-surface">
        <div className="flex items-center justify-between">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-mk-muted transition hover:text-mk-ink dark:text-mk-dark-muted dark:hover:text-mk-ivory"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Início
          </Link>
          <ThemeToggle />
        </div>

        <div className="mt-6 text-center">
          <p className="text-xs font-medium text-mk-muted dark:text-mk-dark-muted">
            Área restrita
          </p>
          <h1 className="mt-2 font-display text-3xl font-medium tracking-tight text-mk-ink dark:text-mk-ivory">
            MK STUDIO
          </h1>
          <div className="mx-auto my-3.5 h-[2px] w-8 bg-mk-gold" />
          <p className="text-xs text-mk-muted dark:text-mk-dark-muted">
            Painel do Personal · Piracaia — SP
          </p>
        </div>

        <form onSubmit={handleSubmit} className="mt-7 space-y-4">
          {locationState?.notice && !error && (
            <div
              role="status"
              className="flex items-start gap-2 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-900 dark:border-emerald-800/60 dark:bg-emerald-950/50 dark:text-emerald-200"
            >
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{locationState.notice}</span>
            </div>
          )}

          {error && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800 dark:border-rose-800/60 dark:bg-rose-950/50 dark:text-rose-200"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}

          <div>
            <label
              htmlFor="email"
              className="mb-1.5 block text-xs font-medium text-mk-muted dark:text-mk-dark-muted"
            >
              E-mail
            </label>
            <input
              id="email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="seu@email.com"
              className="w-full rounded-lg border border-mk-input bg-white px-3.5 py-2.5 text-sm text-mk-ink placeholder:text-mk-muted/60 focus:border-mk-ink focus:outline-none dark:border-mk-dark-rule dark:bg-mk-dark-elevated dark:text-mk-ivory dark:placeholder:text-mk-dark-muted/60 dark:focus:border-mk-gold"
            />
          </div>

          <div>
            <div className="mb-1.5 flex items-center justify-between gap-2">
              <label
                htmlFor="password"
                className="block text-xs font-medium text-mk-muted dark:text-mk-dark-muted"
              >
                Senha
              </label>
              <Link
                to="/esqueci-senha"
                className="text-xs font-medium text-mk-gold-text hover:underline dark:text-mk-gold"
              >
                Esqueci minha senha
              </Link>
            </div>
            <input
              id="password"
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full rounded-lg border border-mk-input bg-white px-3.5 py-2.5 text-sm text-mk-ink placeholder:text-mk-muted/60 focus:border-mk-ink focus:outline-none dark:border-mk-dark-rule dark:bg-mk-dark-elevated dark:text-mk-ivory dark:placeholder:text-mk-dark-muted/60 dark:focus:border-mk-gold"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="mt-2 flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-mk-ink px-4 text-sm font-medium text-white transition hover:bg-mk-ink/90 disabled:cursor-not-allowed disabled:opacity-60 dark:bg-mk-ivory dark:text-mk-ink dark:hover:bg-white"
          >
            {submitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                {slowWakeUp ? 'Conectando ao servidor...' : 'Entrando...'}
              </>
            ) : (
              <>
                <Lock className="h-3.5 w-3.5 text-mk-gold" aria-hidden="true" />
                Entrar no Painel
              </>
            )}
          </button>

          {slowWakeUp && (
            <p
              role="status"
              aria-live="polite"
              className="text-center text-xs text-mk-muted dark:text-mk-dark-muted"
            >
              O servidor seguro está sendo iniciado. Isso pode levar alguns segundos no primeiro
              acesso.
            </p>
          )}
        </form>
      </div>
    </div>
  )
}
