import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  KeyRound,
  Loader2,
  Mail,
  MessageCircle,
} from 'lucide-react'
import { ThemeToggle } from '../components/ThemeToggle'
import { ApiError } from '../services/api'
import {
  requestStudentOtp,
  verifyStudentMagicLink,
  verifyStudentOtp,
  type StudentAuthChannel,
} from '../services/studentPortalAuthService'

export function StudentPortalLoginPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const [searchParams] = useSearchParams()
  const magicToken = searchParams.get('token')?.trim() || ''

  const locationState = location.state as {
    from?: string
    sessionExpired?: boolean
  } | null
  const redirectTo =
    locationState?.from && locationState.from.startsWith('/aluno') && locationState.from !== '/aluno/acesso'
      ? locationState.from
      : '/aluno'

  const [step, setStep] = useState<'request' | 'verify'>('request')
  const [identifier, setIdentifier] = useState('')
  const [channel, setChannel] = useState<StudentAuthChannel>('WHATSAPP')
  const [code, setCode] = useState('')
  const [notice, setNotice] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(
    locationState?.sessionExpired ? 'Sua sessão expirou. Solicite um novo código para entrar.' : null,
  )
  const [submitting, setSubmitting] = useState(false)
  const [verifyingMagicLink, setVerifyingMagicLink] = useState(() => Boolean(magicToken))
  const attemptedTokenRef = useRef<string | null>(null)

  useEffect(() => {
    if (!magicToken || attemptedTokenRef.current === magicToken) {
      return
    }
    attemptedTokenRef.current = magicToken
    let active = true

    verifyStudentMagicLink(magicToken)
      .then(() => {
        if (!active) return
        navigate(redirectTo, { replace: true })
      })
      .catch((err) => {
        if (!active) return
        setVerifyingMagicLink(false)
        setError(
          err instanceof ApiError
            ? err.message
            : 'Link de acesso inválido ou expirado. Solicite um novo código.',
        )
        navigate('/aluno/acesso', { replace: true })
      })

    return () => {
      active = false
    }
  }, [magicToken, navigate, redirectTo])

  async function handleRequestOtp(e: FormEvent) {
    e.preventDefault()
    setError(null)
    setNotice(null)
    setSubmitting(true)

    try {
      const response = await requestStudentOtp(identifier.trim(), channel)
      setNotice(response.message)
      setCode('')
      setStep('verify')
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : 'Não foi possível enviar o código agora. Tente novamente em instantes.',
      )
    } finally {
      setSubmitting(false)
    }
  }

  async function handleVerifyOtp(e: FormEvent) {
    e.preventDefault()
    setError(null)
    setSubmitting(true)

    try {
      await verifyStudentOtp(identifier.trim(), code.trim())
      navigate(redirectTo, { replace: true })
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : 'Não foi possível validar o código agora. Tente novamente.',
      )
    } finally {
      setSubmitting(false)
    }
  }

  if (verifyingMagicLink) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-mk-paper px-4 dark:bg-mk-dark-bg">
        <div
          role="status"
          className="flex flex-col items-center gap-3 rounded-2xl border border-mk-rule bg-white px-8 py-10 text-center dark:border-mk-dark-rule dark:bg-mk-dark-surface"
        >
          <Loader2 className="h-5 w-5 animate-spin text-mk-gold" aria-hidden="true" />
          <p className="text-sm font-medium text-mk-ink dark:text-mk-ivory">
            Validando seu link de acesso...
          </p>
        </div>
      </div>
    )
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
            Portal do Aluno
          </p>
          <h1 className="mt-2 font-display text-3xl font-medium tracking-tight text-mk-ink dark:text-mk-ivory">
            MK STUDIO
          </h1>
          <div className="mx-auto my-3.5 h-[2px] w-8 bg-mk-gold" />
          <p className="text-xs text-mk-muted dark:text-mk-dark-muted">
            Acesse com código de uso único ou link mágico
          </p>
        </div>

        {notice && (
          <div
            role="status"
            className="mt-6 flex items-start gap-2 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-900 dark:border-emerald-800/60 dark:bg-emerald-950/50 dark:text-emerald-200"
          >
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{notice}</span>
          </div>
        )}

        {error && (
          <div
            role="alert"
            className="mt-6 flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800 dark:border-rose-800/60 dark:bg-rose-950/50 dark:text-rose-200"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{error}</span>
          </div>
        )}

        {step === 'request' ? (
          <form onSubmit={handleRequestOtp} className="mt-6 space-y-4">
            <div>
              <label
                htmlFor="student-identifier"
                className="mb-1.5 block text-xs font-medium text-mk-muted dark:text-mk-dark-muted"
              >
                WhatsApp ou e-mail cadastrado
              </label>
              <input
                id="student-identifier"
                type="text"
                required
                autoComplete="username"
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                placeholder="(11) 99999-8888 ou seu@email.com"
                className="w-full rounded-lg border border-mk-input bg-white px-3.5 py-2.5 text-sm text-mk-ink placeholder:text-mk-muted/60 focus:border-mk-ink focus:outline-none dark:border-mk-dark-rule dark:bg-mk-dark-elevated dark:text-mk-ivory dark:placeholder:text-mk-dark-muted/60 dark:focus:border-mk-gold"
              />
            </div>

            <fieldset>
              <legend className="mb-1.5 block text-xs font-medium text-mk-muted dark:text-mk-dark-muted">
                Como prefere receber?
              </legend>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setChannel('WHATSAPP')}
                  className={`flex h-10 items-center justify-center gap-2 rounded-lg border text-xs font-medium transition ${
                    channel === 'WHATSAPP'
                      ? 'border-mk-ink bg-mk-ink text-white dark:border-mk-ivory dark:bg-mk-ivory dark:text-mk-ink'
                      : 'border-mk-input bg-white text-mk-muted hover:text-mk-ink dark:border-mk-dark-rule dark:bg-mk-dark-elevated dark:text-mk-dark-muted dark:hover:text-mk-ivory'
                  }`}
                >
                  <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
                  WhatsApp
                </button>
                <button
                  type="button"
                  onClick={() => setChannel('EMAIL')}
                  className={`flex h-10 items-center justify-center gap-2 rounded-lg border text-xs font-medium transition ${
                    channel === 'EMAIL'
                      ? 'border-mk-ink bg-mk-ink text-white dark:border-mk-ivory dark:bg-mk-ivory dark:text-mk-ink'
                      : 'border-mk-input bg-white text-mk-muted hover:text-mk-ink dark:border-mk-dark-rule dark:bg-mk-dark-elevated dark:text-mk-dark-muted dark:hover:text-mk-ivory'
                  }`}
                >
                  <Mail className="h-3.5 w-3.5" aria-hidden="true" />
                  E-mail
                </button>
              </div>
            </fieldset>

            <button
              type="submit"
              disabled={submitting || !identifier.trim()}
              className="mt-2 flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-mk-ink px-4 text-sm font-medium text-white transition hover:bg-mk-ink/90 disabled:cursor-not-allowed disabled:opacity-60 dark:bg-mk-ivory dark:text-mk-ink dark:hover:bg-white"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  Enviando código...
                </>
              ) : (
                <>
                  <KeyRound className="h-4 w-4 text-mk-gold" aria-hidden="true" />
                  Receber código de acesso
                </>
              )}
            </button>
          </form>
        ) : (
          <form onSubmit={handleVerifyOtp} className="mt-6 space-y-4">
            <div>
              <label
                htmlFor="student-otp-code"
                className="mb-1.5 block text-xs font-medium text-mk-muted dark:text-mk-dark-muted"
              >
                Código de 6 dígitos
              </label>
              <input
                id="student-otp-code"
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength={6}
                pattern="\d{6}"
                required
                value={code}
                onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                placeholder="000000"
                className="w-full rounded-lg border border-mk-input bg-white px-3.5 py-3 text-center font-mono text-2xl tracking-[0.35em] text-mk-ink placeholder:text-mk-muted/40 focus:border-mk-ink focus:outline-none dark:border-mk-dark-rule dark:bg-mk-dark-elevated dark:text-mk-ivory dark:focus:border-mk-gold"
              />
            </div>

            <button
              type="submit"
              disabled={submitting || code.length !== 6}
              className="flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-mk-ink px-4 text-sm font-medium text-white transition hover:bg-mk-ink/90 disabled:cursor-not-allowed disabled:opacity-60 dark:bg-mk-ivory dark:text-mk-ink dark:hover:bg-white"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  Validando...
                </>
              ) : (
                'Entrar no Portal'
              )}
            </button>

            <button
              type="button"
              onClick={() => {
                setStep('request')
                setCode('')
                setError(null)
              }}
              className="flex h-10 w-full items-center justify-center rounded-lg border border-mk-input bg-white px-4 text-xs font-medium text-mk-muted transition hover:text-mk-ink dark:border-mk-dark-rule dark:bg-transparent dark:text-mk-dark-muted dark:hover:text-mk-ivory"
            >
              Alterar contato / Reenviar código
            </button>
          </form>
        )}

        <div className="mt-7 border-t border-mk-rule pt-4 text-center dark:border-mk-dark-rule">
          <p className="text-xs text-mk-muted dark:text-mk-dark-muted">
            Ainda não tem cadastro?{' '}
            <Link
              to="/cadastro"
              className="font-medium text-mk-gold-text hover:underline dark:text-mk-gold"
            >
              Preencher anamnese
            </Link>
          </p>
        </div>
      </div>
    </div>
  )
}
