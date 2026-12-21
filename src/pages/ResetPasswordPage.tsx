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
    <div className="flex min-h-screen items-center justify-center bg-mk-paper px-4 py-10 transition-colors dark:bg-mk-dark-bg">
      <div className="w-full max-w-md rounded-2xl border border-mk-rule bg-white p-7 sm:p-9 dark:border-mk-dark-rule dark:bg-mk-dark-surface">
        <div className="flex items-center justify-between">
          <Link
            to="/login"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-mk-muted transition hover:text-mk-ink dark:text-mk-dark-muted dark:hover:text-mk-ivory"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Voltar ao login
          </Link>
          <ThemeToggle />
        </div>

        <div className="mt-6 text-center">
          <p className="text-xs font-medium text-mk-muted dark:text-mk-dark-muted">
            Segurança da conta
          </p>
          <h1 className="mt-2 font-display text-2xl font-medium tracking-tight text-mk-ink dark:text-mk-ivory">
            Redefinir Senha
          </h1>
          <div className="mx-auto my-3.5 h-[2px] w-8 bg-mk-gold" />
        </div>

        {!token ? (
          <div className="mt-6 space-y-4 text-center">
            <div className="flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 p-3 text-left text-sm text-rose-800 dark:border-rose-800/60 dark:bg-rose-950/50 dark:text-rose-200">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>
                Link de recuperação inválido ou incompleto. Solicite um novo link de redefinição.
              </span>
            </div>
            <Link
              to="/esqueci-senha"
              className="inline-flex h-11 w-full items-center justify-center rounded-lg bg-mk-ink px-4 text-sm font-medium text-white transition hover:bg-mk-ink/90 dark:bg-mk-ivory dark:text-mk-ink dark:hover:bg-white"
            >
              Solicitar novo link
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-7 space-y-4">
            {error && (
              <div className="flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800 dark:border-rose-800/60 dark:bg-rose-950/50 dark:text-rose-200">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{error}</span>
              </div>
            )}

            <div>
              <label
                htmlFor="reset-new-password"
                className="mb-1.5 block text-xs font-medium text-mk-muted dark:text-mk-dark-muted"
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
                className="w-full rounded-lg border border-mk-input bg-white px-3.5 py-2.5 text-sm text-mk-ink placeholder:text-mk-muted/60 focus:border-mk-ink focus:outline-none dark:border-mk-dark-rule dark:bg-mk-dark-elevated dark:text-mk-ivory dark:placeholder:text-mk-dark-muted/60 dark:focus:border-mk-gold"
              />
            </div>

            <div>
              <label
                htmlFor="reset-confirm-password"
                className="mb-1.5 block text-xs font-medium text-mk-muted dark:text-mk-dark-muted"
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
                  Redefinindo...
                </>
              ) : (
                <>
                  <KeyRound className="h-3.5 w-3.5 text-mk-gold" aria-hidden="true" />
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
