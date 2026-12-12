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
  const redirectTo = locationState?.from || '/alunos'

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
    <div className="flex min-h-screen items-center justify-center bg-mk-alabaster px-4 py-10 transition-colors dark:bg-black">
      <div className="w-full max-w-md rounded-[4px] border border-mk-hairline bg-white p-7 shadow-xs sm:p-9 dark:border-white/12 dark:bg-mk-charcoal">
        <div className="flex items-center justify-between">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.14em] text-mk-stone hover:text-black dark:text-mk-stone-dark dark:hover:text-mk-gold"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Início
          </Link>
          <ThemeToggle />
        </div>

        <div className="mt-6 text-center">
          <p className="text-[10px] font-bold uppercase tracking-[0.25em] text-mk-gold-text dark:text-mk-gold">
            Área Restrita
          </p>
          <h1 className="mt-2 font-serif text-3xl font-semibold tracking-[0.04em] text-black dark:text-mk-ivory">
            MK STUDIO
          </h1>
          <div className="mx-auto my-4 h-[1px] w-12 bg-mk-gold" />
          <p className="text-xs text-mk-stone dark:text-mk-stone-dark">
            Painel do Personal • Piracaia — SP
          </p>
        </div>

        <form onSubmit={handleSubmit} className="mt-7 space-y-4">
          {locationState?.notice && !error && (
            <div
              role="status"
              className="flex items-start gap-2 rounded-[4px] border border-emerald-300 bg-emerald-50 p-3 text-sm text-emerald-900 dark:border-emerald-700/60 dark:bg-emerald-950/50 dark:text-emerald-200"
            >
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{locationState.notice}</span>
            </div>
          )}

          {error && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-[4px] border border-rose-300 bg-rose-50 p-3 text-sm text-rose-800 dark:border-rose-800/60 dark:bg-rose-950/50 dark:text-rose-200"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}

          <div>
            <label
              htmlFor="email"
              className="mb-1.5 block text-[11px] font-bold uppercase tracking-[0.14em] text-mk-stone dark:text-mk-stone-dark"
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
              className="w-full rounded-[4px] border border-mk-hairline bg-white px-3.5 py-2.5 text-sm text-black placeholder:text-mk-stone/50 focus:border-black focus:outline-none dark:border-white/15 dark:bg-mk-elevated dark:text-mk-ivory dark:focus:border-mk-gold"
            />
          </div>

          <div>
            <div className="mb-1.5 flex items-center justify-between gap-2">
              <label
                htmlFor="password"
                className="block text-[11px] font-bold uppercase tracking-[0.14em] text-mk-stone dark:text-mk-stone-dark"
              >
                Senha
              </label>
              <Link
                to="/esqueci-senha"
                className="text-[11px] font-semibold text-mk-gold-text hover:underline dark:text-mk-gold"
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
              className="w-full rounded-[4px] border border-mk-hairline bg-white px-3.5 py-2.5 text-sm text-black placeholder:text-mk-stone/50 focus:border-black focus:outline-none dark:border-white/15 dark:bg-mk-elevated dark:text-mk-ivory dark:focus:border-mk-gold"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="mt-2 flex w-full items-center justify-center gap-2 rounded-[4px] bg-mk-gold px-4 py-3.5 text-xs font-bold uppercase tracking-[0.14em] text-black transition hover:bg-mk-gold-hover disabled:cursor-not-allowed disabled:opacity-60"
          >
            {submitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                {slowWakeUp ? 'Conectando ao servidor...' : 'Entrando...'}
              </>
            ) : (
              <>
                <Lock className="h-3.5 w-3.5" />
                Entrar no Painel
              </>
            )}
          </button>

          {slowWakeUp && (
            <p
              role="status"
              aria-live="polite"
              className="text-center text-xs text-mk-stone dark:text-mk-stone-dark"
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
