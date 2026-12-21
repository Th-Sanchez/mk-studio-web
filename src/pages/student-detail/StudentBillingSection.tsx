import { useMemo, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import {
  Check,
  CheckCircle2,
  CircleDollarSign,
  MessageCircle,
  Plus,
  RotateCcw,
  X,
} from 'lucide-react'
import {
  PAYMENT_METHOD_LABELS,
  PAYMENT_STATUS_LABELS,
  formatCurrencyBRL,
  parseCurrencyToCents,
  type CreatePaymentPayload,
  type PaymentItem,
  type PaymentMethod,
} from '../../services/billingService'
import { buildWhatsAppUrl, formatDateBR } from '../../utils/formatters'
import { INPUT_CLASS, LABEL_CLASS } from './constants'

interface StudentBillingSectionProps {
  studentId: string
  studentName: string
  studentPhone: string
  payments: PaymentItem[]
  updatingPaymentId: string | null
  initialOpenForm?: boolean
  onCreatePayment: (payload: Omit<CreatePaymentPayload, 'studentId'>) => Promise<void>
  onMarkPaid: (payment: PaymentItem, method: PaymentMethod) => Promise<void>
  onReopenPayment?: (payment: PaymentItem) => Promise<void>
  onCancelPayment?: (payment: PaymentItem) => Promise<void>
}

function getDefaultMonthInfo(): { referenceMonth: string; label: string; dueDate: string } {
  const now = new Date()
  const year = now.getFullYear()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const monthName = new Intl.DateTimeFormat('pt-BR', { month: 'long' }).format(now)
  const referenceMonth = `${year}-${month}`
  return {
    referenceMonth,
    label: monthName.charAt(0).toUpperCase() + monthName.slice(1),
    dueDate: `${referenceMonth}-10`,
  }
}

export function StudentBillingSection({
  studentId,
  studentName,
  studentPhone,
  payments,
  updatingPaymentId,
  initialOpenForm = false,
  onCreatePayment,
  onMarkPaid,
  onReopenPayment,
  onCancelPayment,
}: StudentBillingSectionProps) {
  const monthDefaults = useMemo(() => getDefaultMonthInfo(), [])
  const [showForm, setShowForm] = useState(() => initialOpenForm)
  const [description, setDescription] = useState(`Mensalidade ${monthDefaults.label}`)
  const [amountInput, setAmountInput] = useState('')
  const [dueDate, setDueDate] = useState(monthDefaults.dueDate)
  const [notes, setNotes] = useState('')
  const [formError, setFormError] = useState<string | null>(null)
  const [creating, setCreating] = useState(false)
  const [methodById, setMethodById] = useState<Record<string, PaymentMethod>>({})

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
            onClick={() => setShowForm((prev) => !prev)}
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
    </section>
  )
}
