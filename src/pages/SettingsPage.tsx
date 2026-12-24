import { useEffect, useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { Check, CheckCircle2, Loader2, Pencil, Plus, Settings, Trash2, X } from 'lucide-react'
import { AppShell } from '../components/AppShell'
import { ApiError } from '../services/api'
import { clearLocalSession } from '../services/authService'
import { formatCurrencyBRL, parseCurrencyToCents } from '../services/billingService'
import {
  createPlanTemplate,
  deletePlanTemplate,
  fetchStudioSettings,
  listPlanTemplates,
  updatePlanTemplate,
  updateStudioSettings,
  type OperatingDayKey,
  type PlanTemplateItem,
} from '../services/settingsService'

const DAY_OPTIONS: Array<{ key: OperatingDayKey; short: string; label: string }> = [
  { key: 'MONDAY', short: 'Seg', label: 'Segunda-feira' },
  { key: 'TUESDAY', short: 'Ter', label: 'Terça-feira' },
  { key: 'WEDNESDAY', short: 'Qua', label: 'Quarta-feira' },
  { key: 'THURSDAY', short: 'Qui', label: 'Quinta-feira' },
  { key: 'FRIDAY', short: 'Sex', label: 'Sexta-feira' },
  { key: 'SATURDAY', short: 'Sáb', label: 'Sábado' },
  { key: 'SUNDAY', short: 'Dom', label: 'Domingo' },
]

const INPUT_CLASS =
  'w-full rounded-lg border border-mk-input bg-white px-3 py-2 text-sm text-mk-ink focus:border-mk-ink focus:outline-none dark:border-mk-dark-rule dark:bg-mk-dark-elevated dark:text-mk-ivory dark:focus:border-mk-gold'

const LABEL_CLASS = 'mb-1 block text-xs font-medium text-mk-muted dark:text-mk-dark-muted'

export function SettingsPage() {
  const navigate = useNavigate()
  const [loading, setLoading] = useState(true)
  const [savingSettings, setSavingSettings] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [feedback, setFeedback] = useState<string | null>(null)

  // Settings fields
  const [studioName, setStudioName] = useState('MK Studio Personal Training')
  const [openingTime, setOpeningTime] = useState('06:00')
  const [closingTime, setClosingTime] = useState('21:00')
  const [durationMinutes, setDurationMinutes] = useState('60')
  const [operatingDays, setOperatingDays] = useState<OperatingDayKey[]>([
    'MONDAY',
    'TUESDAY',
    'WEDNESDAY',
    'THURSDAY',
    'FRIDAY',
    'SATURDAY',
  ])
  const [cancellationHours, setCancellationHours] = useState('12')
  const [reassessmentDays, setReassessmentDays] = useState('60')

  // Plan catalog state
  const [plans, setPlans] = useState<PlanTemplateItem[]>([])
  const [showPlanForm, setShowPlanForm] = useState(false)
  const [editingPlan, setEditingPlan] = useState<PlanTemplateItem | null>(null)
  const [planName, setPlanName] = useState('')
  const [planAmount, setPlanAmount] = useState('')
  const [planDueDay, setPlanDueDay] = useState('10')
  const [planFreq, setPlanFreq] = useState('')
  const [planDesc, setPlanDesc] = useState('')
  const [planActive, setPlanActive] = useState(true)
  const [savingPlan, setSavingPlan] = useState(false)
  const [busyPlanId, setBusyPlanId] = useState<string | null>(null)

  useEffect(() => {
    let active = true
    Promise.resolve()
      .then(() => Promise.all([fetchStudioSettings(), listPlanTemplates(false)]))
      .then(([settings, planList]) => {
        if (!active) return
        setStudioName(settings.studioName)
        setOpeningTime(settings.openingTime.slice(0, 5))
        setClosingTime(settings.closingTime.slice(0, 5))
        setDurationMinutes(String(settings.defaultSessionDurationMinutes))
        setOperatingDays(settings.operatingDays)
        setCancellationHours(String(settings.cancellationNoticeHours))
        setReassessmentDays(String(settings.reassessmentDueDays))
        setPlans(planList)
        setError(null)
      })
      .catch((err: unknown) => {
        if (!active) return
        if (err instanceof ApiError && err.status === 401) {
          clearLocalSession()
          navigate('/login', { replace: true })
          return
        }
        setError(
          err instanceof ApiError
            ? err.message
            : 'Não foi possível carregar as configurações do estúdio.',
        )
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [navigate])

  function notify(msg: string) {
    setFeedback(msg)
    window.setTimeout(() => setFeedback(null), 3500)
  }

  function toggleDay(day: OperatingDayKey) {
    setOperatingDays((prev) =>
      prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day],
    )
  }

  async function handleSaveSettings(e: FormEvent) {
    e.preventDefault()
    setError(null)
    if (closingTime <= openingTime) {
      setError('O horário de fechamento deve ser posterior ao horário de abertura.')
      return
    }
    if (operatingDays.length === 0) {
      setError('Selecione ao menos um dia de funcionamento.')
      return
    }

    setSavingSettings(true)
    try {
      const updated = await updateStudioSettings({
        studioName: studioName.trim(),
        openingTime,
        closingTime,
        defaultSessionDurationMinutes: Number(durationMinutes),
        operatingDays,
        cancellationNoticeHours: Number(cancellationHours),
        reassessmentDueDays: Number(reassessmentDays),
      })
      setOperatingDays(updated.operatingDays)
      notify('Configurações do estúdio salvas com sucesso.')
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : 'Falha ao salvar configurações do estúdio.',
      )
    } finally {
      setSavingSettings(false)
    }
  }

  function openNewPlan() {
    setEditingPlan(null)
    setPlanName('')
    setPlanAmount('')
    setPlanDueDay('10')
    setPlanFreq('')
    setPlanDesc('')
    setPlanActive(true)
    setShowPlanForm(true)
    setError(null)
  }

  function openEditPlan(plan: PlanTemplateItem) {
    setEditingPlan(plan)
    setPlanName(plan.name)
    setPlanAmount((plan.monthlyFeeCents / 100).toFixed(2).replace('.', ','))
    setPlanDueDay(String(plan.defaultDueDay))
    setPlanFreq(plan.weeklyFrequency ? String(plan.weeklyFrequency) : '')
    setPlanDesc(plan.description ?? '')
    setPlanActive(plan.active)
    setShowPlanForm(true)
    setError(null)
  }

  async function handleSubmitPlan(e: FormEvent) {
    e.preventDefault()
    setError(null)
    const cents = parseCurrencyToCents(planAmount)
    if (!cents) {
      setError('Informe um valor mensal válido maior que zero (ex.: 420,00).')
      return
    }
    const payload = {
      name: planName.trim(),
      monthlyFeeCents: cents,
      defaultDueDay: Number(planDueDay),
      weeklyFrequency: planFreq ? Number(planFreq) : null,
      description: planDesc.trim() || null,
      active: planActive,
      displayOrder: editingPlan?.displayOrder ?? plans.length,
    }

    setSavingPlan(true)
    try {
      if (editingPlan) {
        const updated = await updatePlanTemplate(editingPlan.id, payload)
        setPlans((prev) => prev.map((p) => (p.id === updated.id ? updated : p)))
        notify(`Plano "${updated.name}" atualizado.`)
      } else {
        const created = await createPlanTemplate(payload)
        setPlans((prev) => [...prev, created])
        notify(`Plano "${created.name}" adicionado ao catálogo.`)
      }
      setShowPlanForm(false)
      setEditingPlan(null)
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Erro ao salvar plano do catálogo.')
    } finally {
      setSavingPlan(false)
    }
  }

  async function handleDeletePlan(plan: PlanTemplateItem) {
    setBusyPlanId(plan.id)
    setError(null)
    try {
      await deletePlanTemplate(plan.id)
      setPlans((prev) => prev.filter((p) => p.id !== plan.id))
      notify(`Plano "${plan.name}" removido.`)
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Erro ao excluir plano.')
    } finally {
      setBusyPlanId(null)
    }
  }

  return (
    <AppShell
      breadcrumb="Gestão › Configurações"
      title="Configurações"
      titleMuted="do estúdio."
      subtitle="Horários de funcionamento, catálogo de planos e políticas operacionais."
    >
      {feedback && (
        <div
          role="status"
          className="fixed inset-x-4 bottom-20 z-50 mx-auto flex max-w-sm items-center gap-2 rounded-lg border border-mk-rule bg-mk-ink px-4 py-3 text-xs font-medium text-white lg:bottom-6 dark:border-mk-dark-rule dark:bg-mk-dark-elevated"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0 text-mk-gold" aria-hidden="true" />
          <span>{feedback}</span>
        </div>
      )}

      <div className="space-y-5">
        {error && (
          <div
            role="alert"
            className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-800 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-200"
          >
            {error}
          </div>
        )}

        {loading ? (
          <div className="flex items-center justify-center rounded-xl border border-mk-rule bg-white py-16 text-xs text-mk-muted dark:border-mk-dark-rule dark:bg-mk-dark-surface">
            <Loader2 className="mr-2 h-4 w-4 animate-spin text-mk-gold" aria-hidden="true" />
            Carregando configurações...
          </div>
        ) : (
          <>
            {/* Operação e Políticas */}
            <section className="rounded-xl border border-mk-rule bg-white p-5 dark:border-mk-dark-rule dark:bg-mk-dark-surface">
              <div className="mb-4 flex items-center gap-2 border-b border-mk-rule pb-3 dark:border-mk-dark-rule">
                <Settings className="h-4 w-4 text-mk-gold" aria-hidden="true" />
                <h2 className="font-display text-base font-medium text-mk-ink dark:text-mk-ivory">
                  Operação e políticas
                </h2>
              </div>

              <form onSubmit={handleSaveSettings} className="space-y-4">
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                  <div className="sm:col-span-2 lg:col-span-4">
                    <label htmlFor="settings-studio-name" className={LABEL_CLASS}>
                      Nome do estúdio
                    </label>
                    <input
                      id="settings-studio-name"
                      type="text"
                      required
                      maxLength={120}
                      value={studioName}
                      onChange={(e) => setStudioName(e.target.value)}
                      className={INPUT_CLASS}
                    />
                  </div>

                  <div>
                    <label htmlFor="settings-opening-time" className={LABEL_CLASS}>
                      Abertura
                    </label>
                    <input
                      id="settings-opening-time"
                      type="time"
                      required
                      value={openingTime}
                      onChange={(e) => setOpeningTime(e.target.value)}
                      className={`${INPUT_CLASS} font-mono tabular-nums`}
                    />
                  </div>

                  <div>
                    <label htmlFor="settings-closing-time" className={LABEL_CLASS}>
                      Fechamento
                    </label>
                    <input
                      id="settings-closing-time"
                      type="time"
                      required
                      value={closingTime}
                      onChange={(e) => setClosingTime(e.target.value)}
                      className={`${INPUT_CLASS} font-mono tabular-nums`}
                    />
                  </div>

                  <div>
                    <label htmlFor="settings-duration" className={LABEL_CLASS}>
                      Duração padrão (min)
                    </label>
                    <input
                      id="settings-duration"
                      type="number"
                      required
                      min={15}
                      max={240}
                      value={durationMinutes}
                      onChange={(e) => setDurationMinutes(e.target.value)}
                      className={`${INPUT_CLASS} font-mono tabular-nums`}
                    />
                  </div>

                  <div>
                    <label htmlFor="settings-cancellation-hours" className={LABEL_CLASS}>
                      Janela cancelamento (h)
                    </label>
                    <input
                      id="settings-cancellation-hours"
                      type="number"
                      required
                      min={0}
                      max={168}
                      value={cancellationHours}
                      onChange={(e) => setCancellationHours(e.target.value)}
                      className={`${INPUT_CLASS} font-mono tabular-nums`}
                    />
                  </div>

                  <div className="sm:col-span-2 lg:col-span-3">
                    <span className={LABEL_CLASS}>Dias de funcionamento</span>
                    <div
                      role="group"
                      aria-label="Dias de funcionamento"
                      className="flex flex-wrap gap-1.5"
                    >
                      {DAY_OPTIONS.map((day) => {
                        const selected = operatingDays.includes(day.key)
                        return (
                          <button
                            key={day.key}
                            type="button"
                            aria-pressed={selected}
                            aria-label={day.label}
                            onClick={() => toggleDay(day.key)}
                            className={`h-9 rounded-lg border px-3 text-xs font-medium transition ${
                              selected
                                ? 'border-mk-ink bg-mk-ink text-white dark:border-mk-gold dark:bg-mk-gold dark:text-mk-ink'
                                : 'border-mk-rule bg-white text-mk-muted hover:text-mk-ink dark:border-mk-dark-rule dark:bg-mk-dark-elevated dark:text-mk-dark-muted'
                            }`}
                          >
                            {day.short}
                          </button>
                        )
                      })}
                    </div>
                  </div>

                  <div>
                    <label htmlFor="settings-reassessment-days" className={LABEL_CLASS}>
                      Alerta reavaliação (dias)
                    </label>
                    <input
                      id="settings-reassessment-days"
                      type="number"
                      required
                      min={7}
                      max={365}
                      value={reassessmentDays}
                      onChange={(e) => setReassessmentDays(e.target.value)}
                      className={`${INPUT_CLASS} font-mono tabular-nums`}
                    />
                  </div>
                </div>

                <div className="flex justify-end border-t border-mk-rule pt-4 dark:border-mk-dark-rule">
                  <button
                    type="submit"
                    disabled={savingSettings}
                    className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-mk-ink px-4 text-xs font-medium text-white hover:bg-mk-ink/90 disabled:opacity-50 dark:bg-mk-ivory dark:text-mk-ink"
                  >
                    <Check className="h-3.5 w-3.5 text-mk-gold" aria-hidden="true" />
                    <span>{savingSettings ? 'Salvando...' : 'Salvar configurações'}</span>
                  </button>
                </div>
              </form>
            </section>

            {/* Catálogo de Planos */}
            <section className="rounded-xl border border-mk-rule bg-white p-5 dark:border-mk-dark-rule dark:bg-mk-dark-surface">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-mk-rule pb-3 dark:border-mk-dark-rule">
                <div>
                  <h2 className="font-display text-base font-medium text-mk-ink dark:text-mk-ivory">
                    Catálogo de planos mensais
                  </h2>
                  <p className="text-xs text-mk-muted dark:text-mk-dark-muted">
                    Modelos reutilizáveis no onboarding financeiro do dossiê do aluno.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => (showPlanForm ? setShowPlanForm(false) : openNewPlan())}
                  className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-mk-ink px-3 text-xs font-medium text-white hover:bg-mk-ink/90 dark:bg-mk-ivory dark:text-mk-ink"
                >
                  {showPlanForm ? (
                    <>
                      <X className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Fechar</span>
                    </>
                  ) : (
                    <>
                      <Plus className="h-3.5 w-3.5 text-mk-gold" aria-hidden="true" />
                      <span>Novo plano</span>
                    </>
                  )}
                </button>
              </div>

              {showPlanForm && (
                <form
                  onSubmit={handleSubmitPlan}
                  className="mb-4 space-y-3 rounded-lg border border-mk-rule bg-mk-paper p-4 dark:border-mk-dark-rule dark:bg-mk-dark-elevated/60"
                >
                  <div className="grid gap-3 sm:grid-cols-4">
                    <div className="sm:col-span-2">
                      <label htmlFor="catalog-plan-name" className={LABEL_CLASS}>
                        Nome do plano
                      </label>
                      <input
                        id="catalog-plan-name"
                        type="text"
                        required
                        maxLength={120}
                        placeholder="Ex.: Plano 3x/semana"
                        value={planName}
                        onChange={(e) => setPlanName(e.target.value)}
                        className={INPUT_CLASS}
                      />
                    </div>
                    <div>
                      <label htmlFor="catalog-plan-amount" className={LABEL_CLASS}>
                        Valor mensal (R$)
                      </label>
                      <input
                        id="catalog-plan-amount"
                        type="text"
                        required
                        inputMode="decimal"
                        placeholder="420,00"
                        value={planAmount}
                        onChange={(e) => setPlanAmount(e.target.value)}
                        className={`${INPUT_CLASS} font-mono tabular-nums`}
                      />
                    </div>
                    <div>
                      <label htmlFor="catalog-plan-due-day" className={LABEL_CLASS}>
                        Vencimento padrão
                      </label>
                      <input
                        id="catalog-plan-due-day"
                        type="number"
                        required
                        min={1}
                        max={28}
                        value={planDueDay}
                        onChange={(e) => setPlanDueDay(e.target.value)}
                        className={`${INPUT_CLASS} font-mono tabular-nums`}
                      />
                    </div>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-4 sm:items-end">
                    <div>
                      <label htmlFor="catalog-plan-freq" className={LABEL_CLASS}>
                        Frequência (x/sem)
                      </label>
                      <input
                        id="catalog-plan-freq"
                        type="number"
                        min={1}
                        max={7}
                        placeholder="Opcional"
                        value={planFreq}
                        onChange={(e) => setPlanFreq(e.target.value)}
                        className={`${INPUT_CLASS} font-mono tabular-nums`}
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label htmlFor="catalog-plan-desc" className={LABEL_CLASS}>
                        Descrição (opcional)
                      </label>
                      <input
                        id="catalog-plan-desc"
                        type="text"
                        maxLength={300}
                        placeholder="Ex.: Inclui reavaliação bimestral"
                        value={planDesc}
                        onChange={(e) => setPlanDesc(e.target.value)}
                        className={INPUT_CLASS}
                      />
                    </div>
                    <label className="inline-flex h-10 cursor-pointer items-center gap-2 text-xs font-medium text-mk-ink dark:text-mk-ivory">
                      <input
                        type="checkbox"
                        checked={planActive}
                        onChange={(e) => setPlanActive(e.target.checked)}
                        className="h-4 w-4 rounded border-mk-input text-mk-ink focus:ring-mk-gold"
                      />
                      Plano ativo
                    </label>
                  </div>

                  <div className="flex justify-end">
                    <button
                      type="submit"
                      disabled={savingPlan}
                      className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-mk-ink px-4 text-xs font-medium text-white hover:bg-mk-ink/90 disabled:opacity-50 dark:bg-mk-ivory dark:text-mk-ink"
                    >
                      <Check className="h-3.5 w-3.5 text-mk-gold" aria-hidden="true" />
                      <span>{editingPlan ? 'Atualizar plano' : 'Salvar plano'}</span>
                    </button>
                  </div>
                </form>
              )}

              {plans.length === 0 ? (
                <p className="rounded-lg bg-mk-surface/50 p-4 text-center text-xs text-mk-muted dark:bg-mk-dark-elevated/60 dark:text-mk-dark-muted">
                  Nenhum plano padrão cadastrado ainda.
                </p>
              ) : (
                <ul className="divide-y divide-mk-rule dark:divide-mk-dark-rule">
                  {plans.map((plan) => (
                    <li
                      key={plan.id}
                      className="flex flex-col justify-between gap-2 py-3 sm:flex-row sm:items-center"
                    >
                      <div className="space-y-0.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-sm font-medium text-mk-ink dark:text-mk-ivory">
                            {plan.name}
                          </span>
                          <span
                            className={`rounded-full border px-2 py-0.5 text-[10px] font-medium ${
                              plan.active
                                ? 'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-200'
                                : 'border-mk-rule bg-mk-surface text-mk-muted dark:border-mk-dark-rule dark:bg-mk-dark-elevated'
                            }`}
                          >
                            {plan.active ? 'Ativo' : 'Inativo'}
                          </span>
                        </div>
                        <p className="font-mono text-xs tabular-nums text-mk-muted dark:text-mk-dark-muted">
                          {formatCurrencyBRL(plan.monthlyFeeCents)} · vence dia {plan.defaultDueDay}
                          {plan.weeklyFrequency ? ` · ${plan.weeklyFrequency}x/sem` : ''}
                          {plan.description ? ` · ${plan.description}` : ''}
                        </p>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => openEditPlan(plan)}
                          aria-label={`Editar plano ${plan.name}`}
                          className="inline-flex h-8 items-center gap-1 rounded-lg border border-mk-rule bg-white px-2.5 text-xs font-medium text-mk-ink hover:bg-mk-surface dark:border-mk-dark-rule dark:bg-mk-dark-elevated dark:text-mk-ivory"
                        >
                          <Pencil className="h-3 w-3 text-mk-gold" aria-hidden="true" />
                          Editar
                        </button>
                        <button
                          type="button"
                          disabled={busyPlanId === plan.id}
                          onClick={() => void handleDeletePlan(plan)}
                          aria-label={`Excluir plano ${plan.name}`}
                          className="inline-flex h-8 items-center gap-1 rounded-lg border border-mk-rule bg-white px-2.5 text-xs font-medium text-mk-muted hover:text-mk-crimson disabled:opacity-40 dark:border-mk-dark-rule dark:bg-mk-dark-elevated"
                        >
                          <Trash2 className="h-3 w-3" aria-hidden="true" />
                          Excluir
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </>
        )}
      </div>
    </AppShell>
  )
}
