import { useMemo, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import {
  Check,
  CheckCircle2,
  CircleDollarSign,
  MessageCircle,
  Pencil,
  Plus,
  QrCode,
  RotateCcw,
  Trash2,
  X,
} from 'lucide-react'
import { PixChargeModal } from '../../components/PixChargeModal'
import {
  PAYMENT_METHOD_LABELS,
  PAYMENT_STATUS_LABELS,
  formatCurrencyBRL,
  parseCurrencyToCents,
  type CreatePaymentPayload,
  type PaymentItem,
  type PaymentMethod,
} from '../../services/billingService'
import type { PlanTemplateItem } from '../../services/settingsService'
import type { UpdateStudentBillingPlanPayload } from '../../types/anamnesis'
import { buildWhatsAppUrl, formatDateBR } from '../../utils/formatters'
import { INPUT_CLASS, LABEL_CLASS } from './constants'

interface StudentBillingSectionProps {
  studentId: string
  studentName: string
  studentPhone: string
  payments: PaymentItem[]
  planName?: string | null
  monthlyFeeCents?: number | null
  billingDueDay?: number | null
  planTemplates?: PlanTemplateItem[]
  updatingPaymentId: string | null
  initialOpenForm?: boolean
  initialOpenPlanForm?: boolean
  onCreatePayment: (payload: Omit<CreatePaymentPayload, 'studentId'>) => Promise<void>
  onMarkPaid: (payment: PaymentItem, method: PaymentMethod) => Promise<void>
  onReopenPayment?: (payment: PaymentItem) => Promise<void>
  onCancelPayment?: (payment: PaymentItem) => Promise<void>
  onIssuePix?: (payment: PaymentItem) => Promise<PaymentItem | void>
  onSaveBillingPlan?: (payload: UpdateStudentBillingPlanPayload) => Promise<void>
}

function formatCentsToInput(cents: number | null | undefined): string {
  if (!cents || cents <= 0) return ''
  return (cents / 100).toFixed(2).replace('.', ',')
}

function getDefaultMonthInfo(dueDay?: number | null): {
  referenceMonth: string
  label: string
  dueDate: string
} {
  const now = new Date()
  const year = now.getFullYear()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const monthName = new Intl.DateTimeFormat('pt-BR', { month: 'long' }).format(now)
  const referenceMonth = `${year}-${month}`
  const safeDay = dueDay && dueDay >= 1 && dueDay <= 28 ? String(dueDay).padStart(2, '0') : '10'
  return {
    referenceMonth,
    label: monthName.charAt(0).toUpperCase() + monthName.slice(1),
    dueDate: `${referenceMonth}-${safeDay}`,
  }
}

export function StudentBillingSection({
  studentId,
  studentName,
  studentPhone,
  payments,
  planName,
  monthlyFeeCents,
  billingDueDay,
  planTemplates = [],
  updatingPaymentId,
  initialOpenForm = false,
  initialOpenPlanForm = false,
  onCreatePayment,
  onMarkPaid,
  onReopenPayment,
  onCancelPayment,
  onIssuePix,
  onSaveBillingPlan,
}: StudentBillingSectionProps) {
  const hasPlan = Boolean(monthlyFeeCents && billingDueDay)
  const monthDefaults = useMemo(() => getDefaultMonthInfo(billingDueDay), [billingDueDay])
  const [showForm, setShowForm] = useState(() => initialOpenForm)
  const [description, setDescription] = useState(() =>
    hasPlan
      ? `${planName || 'Plano Mensal'} — ${monthDefaults.label}`
      : `Mensalidade ${monthDefaults.label}`,
  )
  const [amountInput, setAmountInput] = useState(() => formatCentsToInput(monthlyFeeCents))
  const [dueDate, setDueDate] = useState(monthDefaults.dueDate)
  const [notes, setNotes] = useState('')
  const [formError, setFormError] = useState<string | null>(null)
  const [creating, setCreating] = useState(false)
  const [methodById, setMethodById] = useState<Record<string, PaymentMethod>>({})

  const [showPlanForm, setShowPlanForm] = useState(
    () => Boolean(onSaveBillingPlan) && initialOpenPlanForm,
  )
  const [planNameInput, setPlanNameInput] = useState(() => planName || '')
  const [planAmountInput, setPlanAmountInput] = useState(() => formatCentsToInput(monthlyFeeCents))
  const [planDueDayInput, setPlanDueDayInput] = useState(() =>
    billingDueDay ? String(billingDueDay) : '10',
  )
  const [planError, setPlanError] = useState<string | null>(null)
  const [savingPlan, setSavingPlan] = useState(false)
  const [pixModalPayment, setPixModalPayment] = useState<PaymentItem | null>(null)
  const [copiedPixId, setCopiedPixId] = useState<string | null>(null)

  function handleToggleCreateForm() {
    if (!showForm) {
      setDescription(
        hasPlan
          ? `${planName || 'Plano Mensal'} — ${monthDefaults.label}`
          : `Mensalidade ${monthDefaults.label}`,
      )
      setAmountInput(formatCentsToInput(monthlyFeeCents))
      setDueDate(monthDefaults.dueDate)
      setFormError(null)
    }
    setShowForm((prev) => !prev)
  }

  function handleTogglePlanForm() {
    if (!showPlanForm) {
      setPlanNameInput(planName || '')
      setPlanAmountInput(formatCentsToInput(monthlyFeeCents))
      setPlanDueDayInput(billingDueDay ? String(billingDueDay) : '10')
      setPlanError(null)
    }
    setShowPlanForm((prev) => !prev)
  }

  async function handleSubmitPlan(e: FormEvent) {
    e.preventDefault()
    if (!onSaveBillingPlan) return
    setPlanError(null)
    const cents = parseCurrencyToCents(planAmountInput)
    if (!cents) {
      setPlanError('Informe um valor mensal válido maior que zero (ex.: 350,00).')
      return
    }
    const dayNum = Number(planDueDayInput)
    if (!Number.isInteger(dayNum) || dayNum < 1 || dayNum > 28) {
      setPlanError('O dia de vencimento deve estar entre 1 e 28.')
      return
    }
    setSavingPlan(true)
    try {
      await onSaveBillingPlan({
        planName: planNameInput.trim() || 'Plano Mensal',
        monthlyFeeCents: cents,
        billingDueDay: dayNum,
      })
      setShowPlanForm(false)
    } catch {
      // Erro exibido pelo componente pai
    } finally {
      setSavingPlan(false)
    }
  }

  async function handleClearPlan() {
    if (!onSaveBillingPlan) return
    setSavingPlan(true)
    setPlanError(null)
    try {
      await onSaveBillingPlan({
        planName: null,
        monthlyFeeCents: null,
        billingDueDay: null,
      })
      setShowPlanForm(false)
    } catch {
      // Erro exibido pelo componente pai
    } finally {
      setSavingPlan(false)
    }
  }

  const totals = useMemo(() => {
    let paidCents = 0
    let pendingCents = 0
    let overdueCents = 0
    for (const payment of payments) {
      if (payment.status === 'PAID') paidCents += payment.amountCents
      else if (payment.status === 'PENDING') {
        pendingCents += payment.amountCents
        if (payment.overdue) overdueCents += payment.amountCents
      }
    }
    return { paidCents, pendingCents, overdueCents }
  }, [payments])

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setFormError(null)
    const amountCents = parseCurrencyToCents(amountInput)
    if (!amountCents) {
      setFormError('Informe um valor válido maior que zero (ex.: 350,00).')
      return
    }
    setCreating(true)
    try {
      await onCreatePayment({
        description: description.trim(),
        referenceMonth: dueDate.slice(0, 7) || monthDefaults.referenceMonth,
        amountCents,
        dueDate,
        notes: notes.trim() || null,
      })
      setAmountInput('')
      setNotes('')
      setShowForm(false)
    } catch {
      // Erro exibido pelo componente pai
    } finally {
      setCreating(false)
    }
  }

  const firstName = studentName.split(' ')[0] || studentName

  return (
    <section className="space-y-4 rounded-xl border border-mk-rule bg-white p-5 dark:border-mk-dark-rule dark:bg-mk-dark-surface">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-mk-rule pb-3 dark:border-mk-dark-rule">
        <div className="flex items-center gap-2">
          <CircleDollarSign className="h-4 w-4 text-mk-gold" aria-hidden="true" />
          <h3 className="font-display text-base font-medium text-mk-ink dark:text-mk-ivory">
            Mensalidades e Pagamentos
          </h3>
        </div>

        <div className="flex items-center gap-2">
          <Link
            to={`/financeiro?studentId=${studentId}`}
            className="text-xs font-medium text-mk-muted transition hover:text-mk-ink dark:text-mk-dark-muted dark:hover:text-mk-ivory"
          >
            Gerenciar no financeiro →
          </Link>

          <button
            type="button"
            aria-expanded={showForm}
            onClick={handleToggleCreateForm}
            className={`inline-flex h-8 items-center gap-1.5 rounded-lg px-3 text-xs font-medium transition ${
              showForm
                ? 'border border-mk-rule bg-white text-mk-muted hover:text-mk-ink dark:border-mk-dark-rule dark:bg-mk-dark-elevated dark:text-mk-dark-muted'
                : 'bg-mk-ink text-white hover:bg-mk-ink/90 dark:bg-mk-ivory dark:text-mk-ink dark:hover:bg-white'
            }`}
          >
            {showForm ? (
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <Plus className="h-3.5 w-3.5 text-mk-gold" aria-hidden="true" />
            )}
            <span>{showForm ? 'Cancelar' : 'Nova cobrança'}</span>
          </button>
        </div>
      </div>

      {/* Resumo individual */}
      <div className="grid grid-cols-3 gap-2.5">
        <div className="rounded-lg border border-mk-rule bg-mk-paper p-3 dark:border-mk-dark-rule dark:bg-mk-dark-elevated">
          <p className="text-[11px] font-medium text-mk-muted dark:text-mk-dark-muted">
            Total pago
          </p>
          <p className="mt-0.5 font-mono text-sm font-medium text-mk-emerald sm:text-base dark:text-emerald-300">
            {formatCurrencyBRL(totals.paidCents)}
          </p>
        </div>
        <div className="rounded-lg border border-mk-rule bg-mk-paper p-3 dark:border-mk-dark-rule dark:bg-mk-dark-elevated">
          <p className="text-[11px] font-medium text-mk-muted dark:text-mk-dark-muted">
            Pendente
          </p>
          <p className="mt-0.5 font-mono text-sm font-medium text-mk-ink sm:text-base dark:text-mk-ivory">
            {formatCurrencyBRL(totals.pendingCents)}
          </p>
        </div>
        <div className="rounded-lg border border-mk-rule bg-mk-paper p-3 dark:border-mk-dark-rule dark:bg-mk-dark-elevated">
          <p className="text-[11px] font-medium text-mk-muted dark:text-mk-dark-muted">
            Em atraso
          </p>
          <p className="mt-0.5 font-mono text-sm font-medium text-mk-crimson sm:text-base dark:text-rose-300">
            {formatCurrencyBRL(totals.overdueCents)}
          </p>
        </div>
      </div>

      {/* Plano mensal padrão */}
      {onSaveBillingPlan && (
        <div className="rounded-lg border border-mk-rule bg-mk-paper p-3.5 dark:border-mk-dark-rule dark:bg-mk-dark-elevated/60">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-[11px] font-medium text-mk-muted dark:text-mk-dark-muted">
                Plano mensal padrão
              </p>
              {hasPlan ? (
                <p className="mt-0.5 text-xs font-medium text-mk-ink dark:text-mk-ivory">
                  {planName || 'Plano Mensal'} ·{' '}
                  <span className="font-mono">{formatCurrencyBRL(monthlyFeeCents!)}</span> · vence
                  dia <span className="font-mono">{billingDueDay}</span>
                </p>
              ) : (
                <p className="mt-0.5 text-xs text-mk-muted dark:text-mk-dark-muted">
                  Nenhum plano mensal configurado
                </p>
              )}
            </div>
            <button
              type="button"
              aria-expanded={showPlanForm}
              onClick={handleTogglePlanForm}
              className="inline-flex h-7 items-center gap-1 rounded-lg border border-mk-rule bg-white px-2.5 text-[11px] font-medium text-mk-ink transition hover:border-mk-ink/40 dark:border-mk-dark-rule dark:bg-mk-dark-surface dark:text-mk-ivory"
            >
              {showPlanForm ? (
                <>
                  <X className="h-3 w-3" aria-hidden="true" />
                  <span>Fechar</span>
                </>
              ) : (
                <>
                  <Pencil className="h-3 w-3 text-mk-gold" aria-hidden="true" />
                  <span>{hasPlan ? 'Editar plano' : 'Configurar plano'}</span>
                </>
              )}
            </button>
          </div>

          {showPlanForm && (
            <form
              onSubmit={handleSubmitPlan}
              className="mt-3 space-y-3 border-t border-mk-rule pt-3 dark:border-mk-dark-rule"
            >
              {planError && (
                <div
                  role="alert"
                  className="rounded-lg border border-mk-crimson/30 bg-mk-crimson/5 px-3 py-2 text-xs text-mk-crimson"
                >
                  {planError}
                </div>
              )}

              {planTemplates.length > 0 && (
                <div>
                  <label htmlFor="plan-catalog-picker" className={LABEL_CLASS}>
                    Aplicar plano do catálogo (opcional)
                  </label>
                  <select
                    id="plan-catalog-picker"
                    defaultValue=""
                    onChange={(e) => {
                      const picked = planTemplates.find((tpl) => tpl.id === e.target.value)
                      if (!picked) return
                      setPlanNameInput(picked.name)
                      setPlanAmountInput(formatCentsToInput(picked.monthlyFeeCents))
                      setPlanDueDayInput(String(picked.defaultDueDay))
                    }}
                    className={INPUT_CLASS}
                  >
                    <option value="">Selecionar modelo salvo...</option>
                    {planTemplates.map((tpl) => (
                      <option key={tpl.id} value={tpl.id}>
                        {tpl.name} · {formatCurrencyBRL(tpl.monthlyFeeCents)} · dia {tpl.defaultDueDay}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div>
                  <label htmlFor="plan-name" className={LABEL_CLASS}>
                    Nome do plano
                  </label>
                  <input
                    id="plan-name"
                    type="text"
                    maxLength={120}
                    placeholder="Ex.: Plano 3x/semana"
                    value={planNameInput}
                    onChange={(e) => setPlanNameInput(e.target.value)}
                    className={INPUT_CLASS}
                  />
                </div>
                <div>
                  <label htmlFor="plan-amount" className={LABEL_CLASS}>
                    Valor mensal (R$)
                  </label>
                  <input
                    id="plan-amount"
                    type="text"
                    required
                    inputMode="decimal"
                    placeholder="350,00"
                    value={planAmountInput}
                    onChange={(e) => setPlanAmountInput(e.target.value)}
                    className={INPUT_CLASS}
                  />
                </div>
                <div>
                  <label htmlFor="plan-due-day" className={LABEL_CLASS}>
                    Dia de vencimento
                  </label>
                  <input
                    id="plan-due-day"
                    type="number"
                    required
                    min={1}
                    max={28}
                    value={planDueDayInput}
                    onChange={(e) => setPlanDueDayInput(e.target.value)}
                    className={INPUT_CLASS}
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-end gap-2">
                {hasPlan && (
                  <button
                    type="button"
                    disabled={savingPlan}
                    onClick={() => void handleClearPlan()}
                    className="inline-flex h-8 items-center gap-1 rounded-lg border border-mk-rule bg-white px-2.5 text-xs font-medium text-mk-crimson transition hover:border-mk-crimson/50 disabled:opacity-40 dark:border-mk-dark-rule dark:bg-mk-dark-surface"
                  >
                    <Trash2 className="h-3 w-3" aria-hidden="true" />
                    <span>Remover plano</span>
                  </button>
                )}
                <button
                  type="submit"
                  disabled={savingPlan}
                  className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-mk-ink px-3.5 text-xs font-medium text-white transition hover:bg-mk-ink/90 disabled:opacity-50 dark:bg-mk-ivory dark:text-mk-ink"
                >
                  <Check className="h-3.5 w-3.5 text-mk-gold" aria-hidden="true" />
                  <span>{savingPlan ? 'Salvando...' : 'Salvar plano'}</span>
                </button>
              </div>
            </form>
          )}
        </div>
      )}

      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="space-y-3 rounded-lg border border-mk-rule bg-mk-surface/50 p-4 dark:border-mk-dark-rule dark:bg-mk-dark-elevated/60"
        >
          {formError && (
            <div
              role="alert"
              className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-200"
            >
              {formError}
            </div>
          )}

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="sm:col-span-1">
              <label htmlFor="inline-billing-description" className={LABEL_CLASS}>
                Descrição
              </label>
              <input
                id="inline-billing-description"
                type="text"
                required
                maxLength={150}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className={INPUT_CLASS}
              />
            </div>

            <div>
              <label htmlFor="inline-billing-amount" className={LABEL_CLASS}>
                Valor (R$)
              </label>
              <input
                id="inline-billing-amount"
                type="text"
                required
                inputMode="decimal"
                placeholder="350,00"
                value={amountInput}
                onChange={(e) => setAmountInput(e.target.value)}
                className={INPUT_CLASS}
              />
            </div>

            <div>
              <label htmlFor="inline-billing-due-date" className={LABEL_CLASS}>
                Vencimento
              </label>
              <input
                id="inline-billing-due-date"
                type="date"
                required
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className={INPUT_CLASS}
              />
            </div>
          </div>

          <div>
            <label htmlFor="inline-billing-notes" className={LABEL_CLASS}>
              Observações (opcional)
            </label>
            <input
              id="inline-billing-notes"
              type="text"
              maxLength={1000}
              placeholder="Ex.: Plano mensal 3x/semana"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className={INPUT_CLASS}
            />
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={creating}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-mk-ink px-4 text-xs font-medium text-white transition hover:bg-mk-ink/90 disabled:opacity-50 dark:bg-mk-ivory dark:text-mk-ink dark:hover:bg-white"
            >
              <Check className="h-3.5 w-3.5 text-mk-gold" aria-hidden="true" />
              <span>{creating ? 'Salvando...' : 'Confirmar cobrança'}</span>
            </button>
          </div>
        </form>
      )}

      {payments.length === 0 ? (
        <p className="rounded-lg bg-mk-surface/50 p-3.5 text-center text-xs text-mk-muted dark:bg-mk-dark-elevated/60 dark:text-mk-dark-muted">
          Nenhuma cobrança registrada para este aluno.
        </p>
      ) : (
        <ul className="divide-y divide-mk-rule dark:divide-mk-dark-rule">
          {payments.map((payment) => {
            const busy = updatingPaymentId === payment.id
            const selectedMethod = methodById[payment.id] || 'PIX'
            const whatsappText =
              payment.status === 'PAID'
                ? `Olá ${firstName}, confirmamos o recebimento de "${payment.description}" (${formatCurrencyBRL(payment.amountCents)}). Obrigado!`
                : `Olá ${firstName}, tudo bem? Passando para lembrar da cobrança "${payment.description}" (${formatCurrencyBRL(payment.amountCents)}) com vencimento em ${formatDateBR(payment.dueDate)}.`

            return (
              <li
                key={payment.id}
                className="flex flex-col justify-between gap-2.5 py-3 first:pt-0 last:pb-0 text-xs sm:flex-row sm:items-center"
              >
                <div className="space-y-0.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono font-medium text-mk-ink dark:text-mk-ivory">
                      {formatCurrencyBRL(payment.amountCents)}
                    </span>
                    <span className="text-mk-muted dark:text-mk-dark-muted">
                      {payment.description}
                    </span>
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-mk-rule bg-white px-2 py-0.5 text-[11px] font-medium text-mk-ink dark:border-mk-dark-rule dark:bg-mk-dark-elevated dark:text-mk-ivory">
                      <span
                        className={`h-1.5 w-1.5 rounded-full ${
                          payment.status === 'PAID'
                            ? 'bg-mk-emerald'
                            : payment.overdue
                              ? 'bg-mk-crimson'
                              : payment.status === 'CANCELED'
                                ? 'bg-mk-muted/60'
                                : 'bg-mk-gold'
                        }`}
                        aria-hidden="true"
                      />
                      {payment.overdue ? 'Em atraso' : PAYMENT_STATUS_LABELS[payment.status]}
                    </span>
                  </div>
                  <p className="font-mono text-[11px] text-mk-muted dark:text-mk-dark-muted">
                    Venc.: {formatDateBR(payment.dueDate)}
                    {payment.paymentMethod
                      ? ` · ${PAYMENT_METHOD_LABELS[payment.paymentMethod]}`
                      : ''}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  {payment.status === 'PENDING' && (
                    <>
                      {payment.pixCopyPaste && (
                        <button
                          type="button"
                          onClick={async () => {
                            try {
                              await navigator.clipboard?.writeText(payment.pixCopyPaste!)
                            } catch {
                              // Fallback silencioso
                            }
                            setCopiedPixId(payment.id)
                            window.setTimeout(() => {
                              setCopiedPixId((curr) => (curr === payment.id ? null : curr))
                            }, 2000)
                          }}
                          className="inline-flex h-7 items-center gap-1 rounded-lg border border-mk-rule bg-white px-2 text-[11px] font-medium text-mk-ink transition hover:border-mk-gold dark:border-mk-dark-rule dark:bg-mk-dark-elevated dark:text-mk-ivory"
                        >
                          {copiedPixId === payment.id ? (
                            <Check className="h-3 w-3 text-mk-emerald" aria-hidden="true" />
                          ) : (
                            <QrCode className="h-3 w-3 text-mk-gold-text dark:text-mk-gold" aria-hidden="true" />
                          )}
                          {copiedPixId === payment.id ? 'Copiado' : 'Copiar Pix'}
                        </button>
                      )}

                      {(payment.pixCopyPaste || onIssuePix) && (
                        <button
                          type="button"
                          disabled={busy}
                          onClick={async () => {
                            if (payment.pixCopyPaste) {
                              setPixModalPayment(payment)
                            } else if (onIssuePix) {
                              const updated = await onIssuePix(payment)
                              if (updated) setPixModalPayment(updated)
                            }
                          }}
                          className="inline-flex h-7 items-center gap-1 rounded-lg border border-mk-rule bg-white px-2 text-[11px] font-medium text-mk-ink transition hover:border-mk-gold disabled:opacity-40 dark:border-mk-dark-rule dark:bg-mk-dark-elevated dark:text-mk-ivory"
                        >
                          <QrCode className="h-3 w-3" aria-hidden="true" />
                          {payment.pixCopyPaste ? 'QR Code' : 'Gerar Pix'}
                        </button>
                      )}

                      <select
                        aria-label={`Forma de pagamento de ${payment.description}`}
                        value={selectedMethod}
                        disabled={busy}
                        onChange={(e) =>
                          setMethodById((prev) => ({
                            ...prev,
                            [payment.id]: e.target.value as PaymentMethod,
                          }))
                        }
                        className="h-7 rounded-lg border border-mk-input bg-white px-2 text-[11px] text-mk-ink dark:border-mk-dark-rule dark:bg-mk-dark-elevated dark:text-mk-ivory"
                      >
                        {(
                          [
                            'PIX',
                            'CASH',
                            'CREDIT_CARD',
                            'DEBIT_CARD',
                            'BANK_TRANSFER',
                            'OTHER',
                          ] as const
                        ).map((method) => (
                          <option key={method} value={method}>
                            {PAYMENT_METHOD_LABELS[method]}
                          </option>
                        ))}
                      </select>

                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => void onMarkPaid(payment, selectedMethod)}
                        aria-label={`Dar baixa em ${payment.description}`}
                        className="inline-flex h-7 items-center gap-1 rounded-lg bg-mk-ink px-2.5 text-[11px] font-medium text-white transition hover:bg-mk-ink/90 disabled:opacity-40 dark:bg-mk-ivory dark:text-mk-ink"
                      >
                        <CheckCircle2 className="h-3 w-3 text-mk-gold" aria-hidden="true" />
                        Dar baixa
                      </button>

                      {onCancelPayment && (
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => void onCancelPayment(payment)}
                          className="inline-flex h-7 items-center rounded-lg border border-mk-rule bg-white px-2 text-[11px] font-medium text-mk-muted transition hover:text-mk-ink disabled:opacity-40 dark:border-mk-dark-rule dark:bg-mk-dark-elevated dark:text-mk-dark-muted"
                        >
                          Cancelar
                        </button>
                      )}
                    </>
                  )}

                  {(payment.status === 'PAID' || payment.status === 'CANCELED') &&
                    onReopenPayment && (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => void onReopenPayment(payment)}
                        className="inline-flex h-7 items-center gap-1 rounded-lg border border-mk-rule bg-white px-2 text-[11px] font-medium text-mk-muted transition hover:text-mk-ink disabled:opacity-40 dark:border-mk-dark-rule dark:bg-mk-dark-elevated dark:text-mk-dark-muted"
                      >
                        <RotateCcw className="h-3 w-3" aria-hidden="true" />
                        Reabrir
                      </button>
                    )}

                  <a
                    href={buildWhatsAppUrl(studentPhone, whatsappText)}
                    target="_blank"
                    rel="noreferrer"
                    aria-label={`Enviar WhatsApp sobre ${payment.description}`}
                    className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-mk-rule bg-white text-mk-emerald transition hover:border-emerald-300 dark:border-mk-dark-rule dark:bg-mk-dark-elevated"
                  >
                    <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
                  </a>
                </div>
              </li>
            )
          })}
        </ul>
      )}

      {pixModalPayment && (
        <PixChargeModal
          title={pixModalPayment.description}
          subtitle={studentName}
          amountCents={pixModalPayment.amountCents}
          pixCopyPaste={pixModalPayment.pixCopyPaste}
          pixQrCodeDataUrl={pixModalPayment.pixQrCodeDataUrl}
          renewing={updatingPaymentId === pixModalPayment.id}
          onRenew={
            onIssuePix
              ? async () => {
                  const updated = await onIssuePix(pixModalPayment)
                  if (updated) setPixModalPayment(updated)
                }
              : undefined
          }
          onClose={() => setPixModalPayment(null)}
        />
      )}
    </section>
  )
}
