import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { AlertCircle, ArrowLeft, CheckCircle2, Loader2, Mail } from 'lucide-react'
import { ThemeToggle } from '../components/ThemeToggle'
import { ApiError } from '../services/api'
import { requestPasswordReset } from '../services/authService'

export function ForgotPasswordPage() {
  const [email, setEmail] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [confirmation, setConfirmation] = useState<string | null>(null)

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setError(null)
    setConfirmation(null)
    setSubmitting(true)

    try {
      const response = await requestPasswordReset(email.trim())
      setConfirmation(response.message)
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message)
      } else {
        setError('Não foi possível processar a solicitação. Tente novamente em instantes.')
      }
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-mk-alabaster px-4 py-10 transition-colors dark:bg-black">
      <div className="w-full max-w-md rounded-[4px] border border-mk-hairline bg-white p-7 shadow-xs sm:p-9 dark:border-white/12 dark:bg-mk-charcoal">
        <div className="flex items-center justify-between">
          <Link
            to="/login"
            className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.14em] text-mk-stone hover:text-black dark:text-mk-stone-dark dark:hover:text-mk-gold"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Voltar ao login
          </Link>
          <ThemeToggle />
        </div>

        <div className="mt-6 text-center">
          <p className="text-[10px] font-bold uppercase tracking-[0.25em] text-mk-gold-text dark:text-mk-gold">
            Recuperação de Acesso
          </p>
          <h1 className="mt-2 font-serif text-2xl font-semibold tracking-[0.04em] text-black dark:text-mk-ivory">
            Esqueci minha senha
          </h1>
          <div className="mx-auto my-4 h-[1px] w-12 bg-mk-gold" />
          <p className="text-xs leading-relaxed text-mk-stone dark:text-mk-stone-dark">
            Informe o e-mail de administrador para receber o link de redefinição de senha.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="mt-7 space-y-4">
          {error && (
            <div className="flex items-start gap-2 rounded-[4px] border border-rose-300 bg-rose-50 p-3 text-sm text-rose-800 dark:border-rose-800/60 dark:bg-rose-950/50 dark:text-rose-200">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {confirmation && (
            <div className="flex items-start gap-2 rounded-[4px] border border-emerald-300 bg-emerald-50 p-3 text-sm text-emerald-900 dark:border-emerald-700/60 dark:bg-emerald-950/50 dark:text-emerald-200">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{confirmation}</span>
            </div>
          )}

          <div>
            <label
              htmlFor="forgot-email"
              className="mb-1.5 block text-[11px] font-bold uppercase tracking-[0.14em] text-mk-stone dark:text-mk-stone-dark"
            >
              E-mail cadastrado
            </label>
            <input
              id="forgot-email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="seu@email.com"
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
                Enviando...
              </>
            ) : (
              <>
                <Mail className="h-3.5 w-3.5" />
                Enviar instruções
              </>
            )}
          </button>
        </form>
      </div>
    </div>
  )
}
