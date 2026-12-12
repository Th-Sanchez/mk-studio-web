import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { AlertCircle, ArrowLeft, ArrowRight, Loader2, RotateCcw, Send } from 'lucide-react'
import { ThemeToggle } from '../components/ThemeToggle'
import { ApiError, checkApiHealth } from '../services/api'
import { fetchCurrentTerms, submitPublicRegistration } from '../services/studentService'
import {
  createDefaultRegistrationPayload,
  FALLBACK_TERMS,
  type PublicRegistrationPayload,
  type PublicRegistrationResponse,
  type TermsResponse,
} from '../types/anamnesis'
import {
  calculateAge,
  digitsOnly,
  fetchAddressByZipCode,
  formatZipCode,
} from '../utils/formatters'
import { RegistrationSuccessView } from './registration/RegistrationSuccessView'
import { Step1PersonalData } from './registration/Step1PersonalData'
import { Step2EmergencyContact } from './registration/Step2EmergencyContact'
import { Step3MedicalHistory } from './registration/Step3MedicalHistory'
import { Step4PhysicalActivity } from './registration/Step4PhysicalActivity'
import { Step5Goals } from './registration/Step5Goals'
import { Step6PhysicalAssessment } from './registration/Step6PhysicalAssessment'
import { Step7Consent } from './registration/Step7Consent'
import { DRAFT_STORAGE_KEY, loadDraft, STEPS, validateStep } from './registration/wizardConfig'

export function RegistrationWizardPage() {
  const [step, setStep] = useState(1)
  const [form, setForm] = useState<PublicRegistrationPayload>(() => loadDraft())
  const [terms, setTerms] = useState<TermsResponse>(FALLBACK_TERMS)
  const [cepLoading, setCepLoading] = useState(false)
  const [showOptionalMetrics, setShowOptionalMetrics] = useState(false)
  const [stepError, setStepError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [slowWakeUp, setSlowWakeUp] = useState(false)
  const [completed, setCompleted] = useState<PublicRegistrationResponse | null>(null)

  useEffect(() => {
    fetchCurrentTerms()
      .then((data) => {
        setTerms(data)
        setForm((prev) => ({
          ...prev,
          consent: { ...prev.consent, termsVersion: data.version },
        }))
      })
      .catch(() => {
        // Fallback terms already loaded
      })
  }, [])

  useEffect(() => {
    if (completed) return
    try {
      localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(form))
    } catch {
      // Ignore storage quota errors
    }
  }, [form, completed])

  useEffect(() => {
    if (!submitting) return
    const timer = window.setTimeout(() => setSlowWakeUp(true), 4000)
    return () => window.clearTimeout(timer)
  }, [submitting])

  const computedAge = calculateAge(form.personalData.birthDate)

  async function handleZipCodeLookup(rawZip: string) {
    const formatted = formatZipCode(rawZip)
    setForm((prev) => ({
      ...prev,
      personalData: {
        ...prev.personalData,
        address: { ...prev.personalData.address, zipCode: formatted },
      },
    }))

    if (digitsOnly(formatted).length === 8) {
      setCepLoading(true)
      const found = await fetchAddressByZipCode(formatted)
      setCepLoading(false)
      if (found) {
        setForm((prev) => ({
          ...prev,
          personalData: {
            ...prev.personalData,
            address: {
              ...prev.personalData.address,
              street: found.street || prev.personalData.address.street,
              neighborhood: found.neighborhood || prev.personalData.address.neighborhood,
              city: found.city || prev.personalData.address.city,
              state: found.state || prev.personalData.address.state,
            },
          },
        }))
      }
    }
  }

  function handleNext() {
    const error = validateStep(step, form)
    if (error) {
      setStepError(error)
      return
    }
    setStepError(null)
    const nextStep = Math.min(STEPS.length, step + 1)
    if (nextStep === 7) {
      checkApiHealth().catch(() => undefined)
    }
    if (nextStep === 7 && !form.consent.signerName.trim() && form.personalData.fullName.trim()) {
      setForm((prev) => ({
        ...prev,
        consent: { ...prev.consent, signerName: prev.personalData.fullName.trim() },
      }))
    }
    setStep(nextStep)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  function handleBack() {
    setStepError(null)
    setStep((prev) => Math.max(1, prev - 1))
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  function handleResetDraft() {
    if (!window.confirm('Deseja limpar todos os campos preenchidos e recomeçar o formulário?')) {
      return
    }
    localStorage.removeItem(DRAFT_STORAGE_KEY)
    setForm(createDefaultRegistrationPayload())
    setStep(1)
    setStepError(null)
  }

  async function handleSubmit() {
    const error = validateStep(7, form)
    if (error) {
      setStepError(error)
      return
    }

    setStepError(null)
    setSlowWakeUp(false)
    setSubmitting(true)
    try {
      const result = await submitPublicRegistration(form)
      localStorage.removeItem(DRAFT_STORAGE_KEY)
      setCompleted(result)
      window.scrollTo({ top: 0, behavior: 'smooth' })
    } catch (err) {
      if (err instanceof ApiError) {
        const firstFieldError = err.fieldErrors ? Object.values(err.fieldErrors)[0] : null
        setStepError(firstFieldError || err.message)
      } else {
        setStepError('Não foi possível enviar seu cadastro. Tente novamente em instantes.')
      }
    } finally {
      setSubmitting(false)
      setSlowWakeUp(false)
    }
  }

  if (completed) {
    return <RegistrationSuccessView completed={completed} />
  }

  const progressPercent = Math.round((step / STEPS.length) * 100)
  const currentStepInfo = STEPS[step - 1]

  return (
    <div className="min-h-screen bg-mk-alabaster pb-12 transition-colors dark:bg-black">
      <header className="sticky top-0 z-20 border-b border-mk-hairline bg-white/95 backdrop-blur dark:border-white/12 dark:bg-black/95">
        <div className="mx-auto max-w-2xl px-4 py-3.5">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h1 className="font-serif text-base font-semibold tracking-[0.06em] text-black sm:text-lg dark:text-mk-ivory">
                ANAMNESE – MK STUDIO
              </h1>
              <p className="mt-0.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-mk-gold-text dark:text-mk-gold">
                Etapa {step} de {STEPS.length} — {currentStepInfo.title}
              </p>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleResetDraft}
                title="Limpar rascunho"
                aria-label="Limpar rascunho"
                className="inline-flex h-9 items-center gap-1 rounded-[4px] border border-mk-hairline bg-white px-2.5 text-xs font-semibold text-mk-stone hover:border-black hover:text-black dark:border-white/15 dark:bg-mk-elevated dark:text-mk-stone-dark dark:hover:border-mk-gold dark:hover:text-mk-ivory"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                <span className="hidden sm:inline">Limpar</span>
              </button>
              <ThemeToggle />
            </div>
          </div>

          <div
            role="progressbar"
            aria-label="Progresso do cadastro"
            aria-valuenow={step}
            aria-valuemin={1}
            aria-valuemax={STEPS.length}
            aria-valuetext={`Etapa ${step} de ${STEPS.length}: ${currentStepInfo.title}`}
            className="mt-3 h-[3px] w-full overflow-hidden bg-mk-hairline dark:bg-white/10"
          >
            <div
              className="h-full bg-mk-gold transition-all duration-300"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-2xl px-4 pt-6">
        {stepError && (
          <div
            role="alert"
            className="mb-5 flex items-start gap-2.5 rounded-[4px] border border-rose-300 bg-rose-50 p-3.5 text-sm text-rose-800 dark:border-rose-800/60 dark:bg-rose-950/50 dark:text-rose-200"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{stepError}</span>
          </div>
        )}

        <div className="rounded-[4px] border border-mk-hairline bg-white p-5 shadow-2xs sm:p-7 dark:border-white/12 dark:bg-mk-charcoal">
          <div className="border-b border-mk-hairline pb-4 dark:border-white/10">
            <p className="text-[10px] font-bold uppercase tracking-[0.22em] text-mk-gold-text dark:text-mk-gold">
              Seção 0{step} / 0{STEPS.length}
            </p>
            <h2 className="mt-1 font-serif text-2xl font-semibold text-black dark:text-mk-ivory">
              {step}. {currentStepInfo.title}
            </h2>
          </div>

          {step === 1 && (
            <Step1PersonalData
              form={form}
              setForm={setForm}
              computedAge={computedAge}
              cepLoading={cepLoading}
              onZipCodeChange={handleZipCodeLookup}
            />
          )}

          {step === 2 && <Step2EmergencyContact form={form} setForm={setForm} />}

          {step === 3 && <Step3MedicalHistory form={form} setForm={setForm} />}

          {step === 4 && <Step4PhysicalActivity form={form} setForm={setForm} />}

          {step === 5 && <Step5Goals form={form} setForm={setForm} />}

          {step === 6 && (
            <Step6PhysicalAssessment
              form={form}
              setForm={setForm}
              showOptionalMetrics={showOptionalMetrics}
              onToggleOptionalMetrics={() => setShowOptionalMetrics((prev) => !prev)}
            />
          )}

          {step === 7 && <Step7Consent form={form} setForm={setForm} terms={terms} />}

          <div className="mt-8 flex items-center justify-between gap-3 border-t border-mk-hairline pt-5 dark:border-white/10">
            {step > 1 ? (
              <button
                type="button"
                onClick={handleBack}
                className="inline-flex items-center gap-1.5 rounded-[4px] border border-mk-hairline bg-white px-4 py-3 text-xs font-bold uppercase tracking-[0.14em] text-black hover:border-black dark:border-white/20 dark:bg-transparent dark:text-mk-ivory dark:hover:border-mk-gold"
              >
                <ArrowLeft className="h-4 w-4" />
                Voltar
              </button>
            ) : (
              <Link
                to="/"
                className="inline-flex items-center gap-1.5 rounded-[4px] border border-mk-hairline px-3.5 py-3 text-xs font-bold uppercase tracking-[0.14em] text-mk-stone hover:border-black hover:text-black dark:border-white/15 dark:text-mk-stone-dark dark:hover:border-mk-gold dark:hover:text-mk-ivory"
              >
                <ArrowLeft className="h-4 w-4" />
                Início
              </Link>
            )}

            {step < STEPS.length ? (
              <button
                type="button"
                onClick={handleNext}
                className="inline-flex items-center gap-1.5 rounded-[4px] bg-mk-gold px-5 py-3 text-xs font-bold uppercase tracking-[0.14em] text-black transition hover:bg-mk-gold-hover"
              >
                Próximo
                <ArrowRight className="h-4 w-4" />
              </button>
            ) : (
              <button
                type="button"
                disabled={submitting}
                onClick={handleSubmit}
                className="inline-flex items-center gap-2 rounded-[4px] bg-mk-gold px-5 py-3 text-xs font-bold uppercase tracking-[0.14em] text-black transition hover:bg-mk-gold-hover disabled:cursor-not-allowed disabled:opacity-60"
              >
                {submitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    {slowWakeUp ? 'Conectando ao servidor...' : 'Enviando...'}
                  </>
                ) : (
                  <>
                    <Send className="h-4 w-4" />
                    Finalizar Cadastro
                  </>
                )}
              </button>
            )}
          </div>

          {submitting && slowWakeUp && (
            <p
              role="status"
              aria-live="polite"
              className="mt-4 rounded-[4px] border border-mk-hairline bg-mk-alabaster px-3.5 py-2.5 text-center text-xs leading-relaxed text-mk-stone dark:border-white/12 dark:bg-mk-elevated dark:text-mk-stone-dark"
            >
              O servidor seguro está acordando após um período de inatividade. Seu cadastro está
              sendo enviado e isso pode levar alguns segundos — não feche esta página.
            </p>
          )}
        </div>

        <p className="mt-5 text-center text-[11px] text-mk-stone dark:text-mk-stone-dark">
          Seu progresso é salvo automaticamente neste aparelho •{' '}
          <span className="font-semibold uppercase tracking-[0.14em]">
            MK STUDIO — Piracaia, SP
          </span>
        </p>
      </main>
    </div>
  )
}
