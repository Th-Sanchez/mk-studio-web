import { useEffect, useRef, useState, type FormEvent } from 'react'
import { AlertCircle, KeyRound, Loader2, X } from 'lucide-react'
import { ApiError } from '../services/api'
import { changeAdminPassword } from '../services/authService'

interface ChangePasswordModalProps {
  open: boolean
  onClose: () => void
  onSuccess: (message: string) => void
}

function ChangePasswordModalContent({
  onClose,
  onSuccess,
}: Omit<ChangePasswordModalProps, 'open'>) {
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const currentPasswordInputRef = useRef<HTMLInputElement | null>(null)

  useEffect(() => {
    const previouslyFocused =
      document.activeElement instanceof HTMLElement ? document.activeElement : null
    currentPasswordInputRef.current?.focus()
    return () => {
      previouslyFocused?.focus()
    }
  }, [])

  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape' && !submitting) {
        onClose()
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [onClose, submitting])

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setError(null)

    if (
      newPassword.length < 8 ||
      !/[A-Za-z]/.test(newPassword) ||
      !/\d/.test(newPassword)
    ) {
      setError('A nova senha deve ter pelo menos 8 caracteres, incluindo letras e números.')
      return
    }

    if (newPassword !== confirmPassword) {
      setError('A confirmação da nova senha não confere.')
      return
    }

    setSubmitting(true)
    try {
      const response = await changeAdminPassword(currentPassword, newPassword)
      onSuccess(response.message)
      onClose()
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.status === 401) {
          return
        }
        setError(err.message)
      } else {
        setError('Erro ao alterar senha. Tente novamente.')
      }
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 px-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="change-password-title"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && !submitting) {
          onClose()
        }
      }}
    >
      <div className="w-full max-w-md rounded-xl border border-mk-rule bg-white p-6 dark:border-mk-dark-rule dark:bg-mk-dark-surface">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2">
            <KeyRound className="h-4 w-4 text-mk-gold" aria-hidden="true" />
            <h2
              id="change-password-title"
              className="font-display text-lg font-medium text-mk-ink dark:text-mk-ivory"
            >
              Alterar Senha
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar"
            className="rounded-lg p-1 text-mk-muted transition hover:bg-mk-surface hover:text-mk-ink dark:text-mk-dark-muted dark:hover:bg-mk-dark-elevated dark:hover:text-mk-ivory"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <p className="mt-1 text-xs text-mk-muted dark:text-mk-dark-muted">
          Atualize sua senha de acesso ao painel administrativo.
        </p>

        <form onSubmit={handleSubmit} className="mt-5 space-y-3.5">
          {error && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800 dark:border-rose-800/60 dark:bg-rose-950/50 dark:text-rose-200"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}

          <div>
            <label
              htmlFor="modal-current-password"
              className="mb-1 block text-xs font-medium text-mk-muted dark:text-mk-dark-muted"
            >
              Senha atual
            </label>
            <input
              ref={currentPasswordInputRef}
              id="modal-current-password"
              type="password"
              required
              autoComplete="current-password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              className="w-full rounded-lg border border-mk-input bg-white px-3 py-2 text-sm text-mk-ink focus:border-mk-ink focus:outline-none dark:border-mk-dark-rule dark:bg-mk-dark-elevated dark:text-mk-ivory dark:focus:border-mk-gold"
            />
          </div>

          <div>
            <label
              htmlFor="modal-new-password"
              className="mb-1 block text-xs font-medium text-mk-muted dark:text-mk-dark-muted"
            >
              Nova senha
            </label>
            <input
              id="modal-new-password"
              type="password"
              required
              autoComplete="new-password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="Mín. 8 caracteres (letras e números)"
              className="w-full rounded-lg border border-mk-input bg-white px-3 py-2 text-sm text-mk-ink placeholder:text-mk-muted/60 focus:border-mk-ink focus:outline-none dark:border-mk-dark-rule dark:bg-mk-dark-elevated dark:text-mk-ivory dark:placeholder:text-mk-dark-muted/60 dark:focus:border-mk-gold"
            />
          </div>

          <div>
            <label
              htmlFor="modal-confirm-password"
              className="mb-1 block text-xs font-medium text-mk-muted dark:text-mk-dark-muted"
            >
              Confirmar nova senha
            </label>
            <input
              id="modal-confirm-password"
              type="password"
              required
              autoComplete="new-password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className="w-full rounded-lg border border-mk-input bg-white px-3 py-2 text-sm text-mk-ink focus:border-mk-ink focus:outline-none dark:border-mk-dark-rule dark:bg-mk-dark-elevated dark:text-mk-ivory dark:focus:border-mk-gold"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-mk-input bg-white px-4 py-2 text-xs font-medium text-mk-muted transition hover:bg-mk-surface hover:text-mk-ink dark:border-mk-dark-rule dark:bg-mk-dark-elevated dark:text-mk-dark-muted dark:hover:text-mk-ivory"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 rounded-lg bg-mk-ink px-4 py-2 text-xs font-medium text-white transition hover:bg-mk-ink/90 disabled:opacity-60 dark:bg-mk-ivory dark:text-mk-ink dark:hover:bg-white"
            >
              {submitting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              <span>{submitting ? 'Salvando...' : 'Atualizar Senha'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

export function ChangePasswordModal({
  open,
  onClose,
  onSuccess,
}: ChangePasswordModalProps) {
  if (!open) return null
  return <ChangePasswordModalContent onClose={onClose} onSuccess={onSuccess} />
}
