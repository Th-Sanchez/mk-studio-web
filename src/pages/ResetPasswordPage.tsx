import { useState, type FormEvent } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { AlertCircle, ArrowLeft, KeyRound, Loader2 } from 'lucide-react'
import { ThemeToggle } from '../components/ThemeToggle'
import { ApiError } from '../services/api'
import { confirmPasswordReset } from '../services/authService'

function validateNewPassword(password: string, confirmPassword: string): string | null {
  if (password.length < 8 || !/[A-Za-z]/.test(password) || !/\d/.test(password)) {
    return 'A nova senha deve ter pelo menos 8 caracteres, incluindo letras e números.'
  }
  if (password !== confirmPassword) {
    return 'A confirmação da nova senha não confere.'
  }
  return null
}

export function ResetPasswordPage() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const token = searchParams.get('token')?.trim() || ''

  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setError(null)

    const validationError = validateNewPassword(newPassword, confirmPassword)
    if (validationError) {
      setError(validationError)
      return
    }

    setSubmitting(true)
    try {
      const response = await confirmPasswordReset(token, newPassword)
      navigate('/login', {
        replace: true,
        state: { notice: response.message },
      })
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message)
      } else {
        setError('Não foi possível redefinir a senha. Tente novamente em instantes.')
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
            Segurança da Conta
          </p>
          <h1 className="mt-2 font-serif text-2xl font-semibold tracking-[0.04em] text-black dark:text-mk-ivory">
            Redefinir Senha
          </h1>
          <div className="mx-auto my-4 h-[1px] w-12 bg-mk-gold" />
        </div>

        {!token ? (
          <div className="mt-6 space-y-4 text-center">
            <div className="flex items-start gap-2 rounded-[4px] border border-rose-300 bg-rose-50 p-3 text-left text-sm text-rose-800 dark:border-rose-800/60 dark:bg-rose-950/50 dark:text-rose-200">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>
                Link de recuperação inválido ou incompleto. Solicite um novo link de redefinição.
              </span>
            </div>
            <Link
              to="/esqueci-senha"
              className="inline-flex w-full items-center justify-center rounded-[4px] bg-mk-gold px-4 py-3 text-xs font-bold uppercase tracking-[0.14em] text-black transition hover:bg-mk-gold-hover"
            >
              Solicitar novo link
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-7 space-y-4">
            {error && (
              <div className="flex items-start gap-2 rounded-[4px] border border-rose-300 bg-rose-50 p-3 text-sm text-rose-800 dark:border-rose-800/60 dark:bg-rose-950/50 dark:text-rose-200">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <div>
              <label
                htmlFor="reset-new-password"
                className="mb-1.5 block text-[11px] font-bold uppercase tracking-[0.14em] text-mk-stone dark:text-mk-stone-dark"
              >
                Nova senha
              </label>
              <input
                id="reset-new-password"
                type="password"
                required
                autoComplete="new-password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Mínimo 8 caracteres (letras e números)"
                className="w-full rounded-[4px] border border-mk-hairline bg-white px-3.5 py-2.5 text-sm text-black placeholder:text-mk-stone/50 focus:border-black focus:outline-none dark:border-white/15 dark:bg-mk-elevated dark:text-mk-ivory dark:focus:border-mk-gold"
              />
            </div>

            <div>
              <label
                htmlFor="reset-confirm-password"
                className="mb-1.5 block text-[11px] font-bold uppercase tracking-[0.14em] text-mk-stone dark:text-mk-stone-dark"
              >
                Confirmar nova senha
              </label>
              <input
                id="reset-confirm-password"
                type="password"
                required
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Repita a nova senha"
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
                  Redefinindo...
                </>
              ) : (
                <>
                  <KeyRound className="h-3.5 w-3.5" />
                  Salvar nova senha
                </>
              )}
            </button>
          </form>
        )}
      </div>
    </div>
  )
}
