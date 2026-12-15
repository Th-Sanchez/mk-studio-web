import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import {
  ArrowLeft,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  CircleDollarSign,
  LogOut,
  Plus,
  RotateCcw,
  Trash2,
  X,
} from 'lucide-react'
import { ThemeToggle } from '../components/ThemeToggle'
import { ApiError } from '../services/api'
import { clearLocalSession, getStoredAdminUser, logoutAdmin } from '../services/authService'
import {
  PAYMENT_METHOD_LABELS,
  PAYMENT_STATUS_LABELS,
  cancelPayment,
  createPayment,
  deletePayment,
  fetchMonthlyBilling,
  formatCurrencyBRL,
  markPaymentPaid,
  parseCurrencyToCents,
  reopenPayment,
  type MonthlyBillingSummary,
  type PaymentFilterStatus,
  type PaymentItem,
  type PaymentMethod,
} from '../services/billingService'
import { fetchStudents } from '../services/studentService'
import type { StudentListItem } from '../types/anamnesis'
import { formatDateBR } from '../utils/formatters'

function getYearMonthWithOffset(offsetMonths: number): string {
  const now = new Date()
  const target = new Date(now.getFullYear(), now.getMonth() + offsetMonths, 1)
  const year = target.getFullYear()
  const month = String(target.getMonth() + 1).padStart(2, '0')
  return `${year}-${month}`
}

function formatMonthLabel(referenceMonth: string): string {
  const [year, month] = referenceMonth.split('-').map(Number)
  const date = new Date(year, month - 1, 1)
  const label = new Intl.DateTimeFormat('pt-BR', {
    month: 'long',
    year: 'numeric',
  }).format(date)
  return label.charAt(0).toUpperCase() + label.slice(1)
}

function getDefaultDueDate(referenceMonth: string): string {
  return `${referenceMonth}-10`
}

export function BillingPage() {
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const currentUser = getStoredAdminUser()

  const studentFilterId = searchParams.get('studentId') || ''
  const [monthOffset, setMonthOffset] = useState(0)
  const referenceMonth = useMemo(() => getYearMonthWithOffset(monthOffset), [monthOffset])

  const [statusFilter, setStatusFilter] = useState<PaymentFilterStatus>('ALL')
  const [summary, setSummary] = useState<MonthlyBillingSummary | null>(null)
  const [students, setStudents] = useState<StudentListItem[]>([])
  const [loading, setLoading] = useState(true)
  const [reloadKey, setReloadKey] = useState(0)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [feedbackMessage, setFeedbackMessage] = useState<string | null>(null)

  const [showCreateForm, setShowCreateForm] = useState(false)
  const [selectedStudentId, setSelectedStudentId] = useState(studentFilterId)
  const [description, setDescription] = useState('')
  const [amountInput, setAmountInput] = useState('')
  const [dueDate, setDueDate] = useState(() => getDefaultDueDate(getYearMonthWithOffset(0)))
  const [notes, setNotes] = useState('')
  const [creating, setCreating] = useState(false)

  const [methodById, setMethodById] = useState<Record<string, PaymentMethod>>({})
  const [busyPaymentId, setBusyPaymentId] = useState<string | null>(null)
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null)

  useEffect(() => {
    let active = true

    async function loadBilling() {
      setLoading(true)
      setErrorMessage(null)
      try {
        const data = await fetchMonthlyBilling({
          referenceMonth,
          studentId: studentFilterId || undefined,
          status: statusFilter,
        })
        if (active) {
          setSummary(data)
        }
      } catch (err) {
        if (!active) return
        if (err instanceof ApiError && err.status === 401) {
          clearLocalSession()
          navigate('/login', { replace: true })
          return
        }
        setErrorMessage(
          err instanceof Error
            ? err.message
            : 'Não foi possível carregar o painel financeiro.',
        )
      } finally {
        if (active) setLoading(false)
      }
    }

    loadBilling()
    return () => {
      active = false
    }
  }, [referenceMonth, studentFilterId, statusFilter, reloadKey, navigate])

  useEffect(() => {
    let active = true
    fetchStudents({ page: 0, size: 100 })
      .then((res) => {
        if (active) setStudents(res.content)
      })
      .catch(() => {
        // Silencioso caso ocorra fora do fluxo principal
      })
    return () => {
      active = false
    }
  }, [])

  async function handleCreatePayment(e: FormEvent) {
    e.preventDefault()
    if (!selectedStudentId) {
      setErrorMessage('Selecione o aluno para registrar a cobrança.')
      return
    }
    const amountCents = parseCurrencyToCents(amountInput)
    if (!amountCents) {
      setErrorMessage('Informe um valor válido maior que zero (ex.: 350,00).')
      return
    }

    setCreating(true)
    setErrorMessage(null)
    setFeedbackMessage(null)

    try {
      const created = await createPayment({
        studentId: selectedStudentId,
        description,
        referenceMonth: dueDate.slice(0, 7) || referenceMonth,
        amountCents,
        dueDate,
        notes: notes.trim() || null,
      })
      setDescription('')
      setAmountInput('')
      setNotes('')
      setShowCreateForm(false)
      setFeedbackMessage(
        `Cobrança "${created.description}" criada para ${created.studentFullName}.`,
      )
      setReloadKey((k) => k + 1)
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Não foi possível registrar a cobrança.',
      )
    } finally {
      setCreating(false)
    }
  }

  async function handleMarkPaid(payment: PaymentItem) {
    const method = methodById[payment.id] || 'PIX'
    setBusyPaymentId(payment.id)
    setErrorMessage(null)
    setFeedbackMessage(null)

    try {
      const updated = await markPaymentPaid(payment.id, { paymentMethod: method })
      setFeedbackMessage(
        `Pagamento de ${updated.studentFullName} registrado (${PAYMENT_METHOD_LABELS[method]}).`,
      )
      setReloadKey((k) => k + 1)
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Não foi possível dar baixa no pagamento.',
      )
    } finally {
      setBusyPaymentId(null)
    }
  }

  async function handleReopenOrCancel(payment: PaymentItem, action: 'reopen' | 'cancel') {
    setBusyPaymentId(payment.id)
    setErrorMessage(null)
    setFeedbackMessage(null)

    try {
      if (action === 'cancel') {
        await cancelPayment(payment.id)
        setFeedbackMessage(`Cobrança de ${payment.studentFullName} cancelada.`)
      } else {
        await reopenPayment(payment.id)
        setFeedbackMessage(`Cobrança de ${payment.studentFullName} reaberta como pendente.`)
      }
      setReloadKey((k) => k + 1)
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Não foi possível atualizar a cobrança.',
      )
    } finally {
      setBusyPaymentId(null)
    }
  }

  async function handleDelete(payment: PaymentItem) {
    setBusyPaymentId(payment.id)
    setErrorMessage(null)
    setFeedbackMessage(null)

    try {
      await deletePayment(payment.id)
      setConfirmDeleteId(null)
      setFeedbackMessage(`Cobrança "${payment.description}" excluída.`)
      setReloadKey((k) => k + 1)
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Não foi possível excluir a cobrança.',
      )
    } finally {
      setBusyPaymentId(null)
    }
  }

  return (
    <div className="min-h-screen bg-mk-canvas text-black dark:bg-mk-ink dark:text-mk-ivory">
      <header className="sticky top-0 z-20 border-b border-mk-hairline bg-white/95 backdrop-blur dark:border-white/10 dark:bg-mk-surface/95">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <Link
              to="/alunos"
              className="inline-flex h-9 items-center gap-1.5 rounded-[4px] border border-mk-hairline bg-white px-3 text-xs font-bold uppercase tracking-[0.12em] text-black hover:border-black dark:border-white/15 dark:bg-mk-elevated dark:text-mk-ivory dark:hover:border-mk-gold"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Alunos</span>
            </Link>
            <div>
              <h1 className="font-serif text-lg font-semibold leading-none tracking-[0.12em] text-black dark:text-mk-ivory">
                MK STUDIO
              </h1>
              <p className="mt-0.5 text-[10px] font-semibold uppercase tracking-[0.18em] text-mk-gold-text dark:text-mk-gold">
                {currentUser?.name || 'Administração'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <ThemeToggle />
            <button
              type="button"
              onClick={() => {
                void logoutAdmin()
                navigate('/login', { replace: true })
              }}
              title="Sair"
              aria-label="Sair"
              className="inline-flex h-9 w-9 items-center justify-center rounded-[4px] border border-mk-hairline bg-white text-mk-stone hover:border-black hover:text-black dark:border-white/15 dark:bg-mk-elevated dark:text-mk-stone-dark dark:hover:border-mk-gold dark:hover:text-mk-ivory"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl space-y-5 px-4 py-6 sm:px-6 sm:py-8">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.22em] text-mk-gold-text dark:text-mk-gold">
              Financeiro &amp; Mensalidades
            </p>
            <h2 className="mt-1 font-serif text-2xl font-semibold text-black sm:text-3xl dark:text-mk-ivory">
              Controle de Pagamentos
            </h2>
          </div>

          <button
            type="button"
            aria-expanded={showCreateForm}
            onClick={() => {
              setDueDate(getDefaultDueDate(referenceMonth))
              setShowCreateForm((prev) => !prev)
            }}
            className="inline-flex h-10 items-center justify-center gap-1.5 rounded-[4px] bg-mk-gold px-4 text-xs font-bold uppercase tracking-[0.14em] text-black transition hover:bg-mk-gold-hover"
          >
            {showCreateForm ? <X className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
            <span>{showCreateForm ? 'Fechar formulário' : 'Nova cobrança'}</span>
          </button>
        </div>

        {studentFilterId && (
          <div className="flex items-center justify-between rounded-[4px] border border-mk-gold/40 bg-[#FFFDF5] px-4 py-2.5 text-xs dark:border-mk-gold/30 dark:bg-mk-surface">
            <span>Filtrando cobranças de um aluno específico.</span>
            <button
              type="button"
              onClick={() => {
                searchParams.delete('studentId')
                setSearchParams(searchParams)
              }}
              className="font-bold uppercase tracking-wider text-mk-gold-text hover:underline dark:text-mk-gold"
            >
              Mostrar todos
            </button>
          </div>
        )}

        {errorMessage && (
          <div
            role="alert"
            className="rounded-[4px] border border-rose-300 bg-rose-50 px-4 py-3 text-sm text-rose-900 dark:border-rose-500/40 dark:bg-rose-950/40 dark:text-rose-200"
          >
            {errorMessage}
          </div>
        )}

        {feedbackMessage && (
          <div
            role="status"
            className="rounded-[4px] border border-emerald-300 bg-emerald-50 px-4 py-3 text-sm text-emerald-900 dark:border-emerald-500/40 dark:bg-emerald-950/40 dark:text-emerald-200"
          >
            {feedbackMessage}
          </div>
        )}

        {showCreateForm && (
          <section className="rounded-[6px] border border-mk-gold/40 bg-white p-5 dark:border-mk-gold/30 dark:bg-mk-surface">
            <h3 className="mb-4 flex items-center gap-2 text-sm font-bold uppercase tracking-[0.14em] text-black dark:text-mk-ivory">
              <CircleDollarSign className="h-4 w-4 text-mk-gold-text dark:text-mk-gold" />
              Registrar nova cobrança
            </h3>

            <form onSubmit={handleCreatePayment} className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5 sm:col-span-2">
                <label
                  htmlFor="billing-student"
                  className="block text-[11px] font-bold uppercase tracking-[0.12em] text-mk-stone dark:text-mk-stone-dark"
                >
                  Aluno
                </label>
                <select
                  id="billing-student"
                  required
                  value={selectedStudentId}
                  onChange={(e) => setSelectedStudentId(e.target.value)}
                  className="w-full rounded-[4px] border border-mk-hairline bg-white px-3 py-2 text-sm text-black focus:border-mk-gold focus:outline-none dark:border-white/15 dark:bg-mk-elevated dark:text-mk-ivory"
                >
                  <option value="">Selecione um aluno...</option>
                  {students.map((student) => (
                    <option key={student.id} value={student.id}>
                      {student.fullName}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="billing-description"
                  className="block text-[11px] font-bold uppercase tracking-[0.12em] text-mk-stone dark:text-mk-stone-dark"
                >
                  Descrição
                </label>
                <input
                  id="billing-description"
                  type="text"
                  required
                  maxLength={150}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Ex.: Mensalidade Dezembro (3x)"
                  className="w-full rounded-[4px] border border-mk-hairline bg-white px-3 py-2 text-sm text-black focus:border-mk-gold focus:outline-none dark:border-white/15 dark:bg-mk-elevated dark:text-mk-ivory"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label
                    htmlFor="billing-amount"
                    className="block text-[11px] font-bold uppercase tracking-[0.12em] text-mk-stone dark:text-mk-stone-dark"
                  >
                    Valor (R$)
                  </label>
                  <input
                    id="billing-amount"
                    type="text"
                    required
                    inputMode="decimal"
                    value={amountInput}
                    onChange={(e) => setAmountInput(e.target.value)}
                    placeholder="350,00"
                    className="w-full rounded-[4px] border border-mk-hairline bg-white px-3 py-2 text-sm text-black focus:border-mk-gold focus:outline-none dark:border-white/15 dark:bg-mk-elevated dark:text-mk-ivory"
                  />
                </div>
                <div className="space-y-1.5">
                  <label
                    htmlFor="billing-due-date"
                    className="block text-[11px] font-bold uppercase tracking-[0.12em] text-mk-stone dark:text-mk-stone-dark"
                  >
                    Vencimento
                  </label>
                  <input
                    id="billing-due-date"
                    type="date"
                    required
                    value={dueDate}
                    onChange={(e) => setDueDate(e.target.value)}
                    className="w-full rounded-[4px] border border-mk-hairline bg-white px-3 py-2 text-sm text-black focus:border-mk-gold focus:outline-none dark:border-white/15 dark:bg-mk-elevated dark:text-mk-ivory"
                  />
                </div>
              </div>

              <div className="space-y-1.5 sm:col-span-2">
                <label
                  htmlFor="billing-notes"
                  className="block text-[11px] font-bold uppercase tracking-[0.12em] text-mk-stone dark:text-mk-stone-dark"
                >
                  Observações (opcional)
                </label>
                <input
                  id="billing-notes"
                  type="text"
                  maxLength={1000}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Ex.: Plano trimestral com vencimento dia 10"
                  className="w-full rounded-[4px] border border-mk-hairline bg-white px-3 py-2 text-sm text-black focus:border-mk-gold focus:outline-none dark:border-white/15 dark:bg-mk-elevated dark:text-mk-ivory"
                />
              </div>

              <div className="flex justify-end sm:col-span-2">
                <button
                  type="submit"
                  disabled={creating}
                  className="inline-flex h-10 items-center gap-2 rounded-[4px] bg-black px-4 text-xs font-bold uppercase tracking-[0.14em] text-white transition hover:bg-mk-charcoal disabled:opacity-50 dark:bg-mk-gold dark:text-black dark:hover:bg-mk-gold-hover"
                >
                  <Check className="h-3.5 w-3.5" />
                  {creating ? 'Salvando...' : 'Confirmar cobrança'}
                </button>
              </div>
            </form>
          </section>
        )}

        <section className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-[4px] border border-mk-hairline bg-white p-3.5 dark:border-white/10 dark:bg-mk-surface">
            <span className="text-[10px] font-bold uppercase tracking-[0.16em] text-emerald-700 dark:text-emerald-300">
              Recebido
            </span>
            <p className="mt-1 font-serif text-xl font-semibold sm:text-2xl">
              {formatCurrencyBRL(summary?.receivedAmountCents ?? 0)}
            </p>
          </div>
          <div className="rounded-[4px] border border-mk-hairline bg-white p-3.5 dark:border-white/10 dark:bg-mk-surface">
            <span className="text-[10px] font-bold uppercase tracking-[0.16em] text-mk-stone dark:text-mk-stone-dark">
              A receber
            </span>
            <p className="mt-1 font-serif text-xl font-semibold sm:text-2xl">
              {formatCurrencyBRL(summary?.pendingAmountCents ?? 0)}
            </p>
          </div>
          <div className="rounded-[4px] border border-mk-hairline bg-white p-3.5 dark:border-white/10 dark:bg-mk-surface">
            <span className="text-[10px] font-bold uppercase tracking-[0.16em] text-rose-700 dark:text-rose-300">
              Em atraso
            </span>
            <p className="mt-1 font-serif text-xl font-semibold sm:text-2xl">
              {formatCurrencyBRL(summary?.overdueAmountCents ?? 0)}
            </p>
          </div>
          <div className="rounded-[4px] border border-mk-hairline bg-white p-3.5 dark:border-white/10 dark:bg-mk-surface">
            <span className="text-[10px] font-bold uppercase tracking-[0.16em] text-mk-gold-text dark:text-mk-gold">
              Previsto no mês
            </span>
            <p className="mt-1 font-serif text-xl font-semibold sm:text-2xl">
              {formatCurrencyBRL(summary?.expectedAmountCents ?? 0)}
            </p>
          </div>
        </section>

        <div className="flex flex-col justify-between gap-3 rounded-[4px] border border-mk-hairline bg-white p-3.5 sm:flex-row sm:items-center dark:border-white/10 dark:bg-mk-surface">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setMonthOffset((m) => m - 1)}
              aria-label="Mês anterior"
              className="inline-flex h-8 w-8 items-center justify-center rounded-[4px] border border-mk-hairline text-black hover:border-black dark:border-white/15 dark:text-mk-ivory dark:hover:border-mk-gold"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setMonthOffset(0)}
              className="inline-flex h-8 items-center rounded-[4px] border border-mk-hairline px-3 text-[11px] font-bold uppercase tracking-wider text-black hover:border-black dark:border-white/15 dark:text-mk-ivory dark:hover:border-mk-gold"
            >
              Mês atual
            </button>
            <button
              type="button"
              onClick={() => setMonthOffset((m) => m + 1)}
              aria-label="Próximo mês"
              className="inline-flex h-8 w-8 items-center justify-center rounded-[4px] border border-mk-hairline text-black hover:border-black dark:border-white/15 dark:text-mk-ivory dark:hover:border-mk-gold"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
            <span className="ml-1 text-xs font-semibold text-black dark:text-mk-ivory">
              {formatMonthLabel(referenceMonth)}
            </span>
          </div>

          <div
            role="group"
            aria-label="Filtrar por situação da cobrança"
            className="flex flex-wrap gap-1.5"
          >
            {(
              [
                { key: 'ALL', label: 'Todas' },
                { key: 'PENDING', label: 'Pendentes' },
                { key: 'OVERDUE', label: 'Em atraso' },
                { key: 'PAID', label: 'Pagas' },
                { key: 'CANCELED', label: 'Canceladas' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.key}
                type="button"
                aria-pressed={statusFilter === opt.key}
                onClick={() => setStatusFilter(opt.key)}
                className={`rounded-[3px] px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider transition ${
                  statusFilter === opt.key
                    ? 'bg-black text-white dark:bg-mk-gold dark:text-black'
                    : 'bg-mk-alabaster text-mk-stone hover:text-black dark:bg-mk-elevated dark:text-mk-stone-dark dark:hover:text-mk-ivory'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <section className="rounded-[6px] border border-mk-hairline bg-white p-5 dark:border-white/10 dark:bg-mk-surface">
          {loading ? (
            <p className="text-sm text-mk-stone dark:text-mk-stone-dark">
              Carregando cobranças...
            </p>
          ) : !summary || summary.payments.length === 0 ? (
            <p className="text-center text-sm text-mk-stone dark:text-mk-stone-dark">
              Nenhuma cobrança encontrada para este filtro.
            </p>
          ) : (
            <div className="divide-y divide-mk-hairline dark:divide-white/10">
              {summary.payments.map((payment) => {
                const isBusy = busyPaymentId === payment.id
                const selectedMethod = methodById[payment.id] || 'PIX'

                return (
                  <div
                    key={payment.id}
                    className="flex flex-col justify-between gap-3 py-4 first:pt-0 last:pb-0 sm:flex-row sm:items-center"
                  >
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-serif text-lg font-semibold text-black dark:text-mk-ivory">
                          {formatCurrencyBRL(payment.amountCents)}
                        </span>
                        <span
                          className={`rounded-[3px] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
                            payment.status === 'PAID'
                              ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                              : payment.overdue
                                ? 'bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300'
                                : payment.status === 'CANCELED'
                                  ? 'bg-zinc-200 text-zinc-700 dark:bg-white/10 dark:text-mk-stone-dark'
                                  : 'bg-mk-alabaster text-black dark:bg-white/10 dark:text-mk-ivory'
                          }`}
                        >
                          {payment.overdue ? 'Em atraso' : PAYMENT_STATUS_LABELS[payment.status]}
                        </span>
                        {payment.paymentMethod && (
                          <span className="text-[11px] font-medium text-mk-stone dark:text-mk-stone-dark">
                            • {PAYMENT_METHOD_LABELS[payment.paymentMethod]}
                          </span>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-x-2 text-sm">
                        <Link
                          to={`/alunos/${payment.studentId}`}
                          className="font-medium text-black hover:text-mk-gold-text dark:text-mk-ivory dark:hover:text-mk-gold"
                        >
                          {payment.studentFullName}
                        </Link>
                        <span className="text-xs text-mk-stone dark:text-mk-stone-dark">
                          — {payment.description} • Vencimento {formatDateBR(payment.dueDate)}
                        </span>
                      </div>

                      {payment.notes && (
                        <p className="text-xs text-mk-stone dark:text-mk-stone-dark">
                          {payment.notes}
                        </p>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                      {payment.status === 'PENDING' && (
                        <>
                          <select
                            aria-label={`Forma de pagamento de ${payment.studentFullName}`}
                            value={selectedMethod}
                            disabled={isBusy}
                            onChange={(e) =>
                              setMethodById((prev) => ({
                                ...prev,
                                [payment.id]: e.target.value as PaymentMethod,
                              }))
                            }
                            className="h-8 rounded-[3px] border border-mk-hairline bg-white px-2 text-xs text-black dark:border-white/15 dark:bg-mk-elevated dark:text-mk-ivory"
                          >
                            {(['PIX', 'CASH', 'CREDIT_CARD', 'DEBIT_CARD', 'BANK_TRANSFER', 'OTHER'] as const).map(
                              (method) => (
                                <option key={method} value={method}>
                                  {PAYMENT_METHOD_LABELS[method]}
                                </option>
                              ),
                            )}
                          </select>

                          <button
                            type="button"
                            disabled={isBusy}
                            aria-label={`Dar baixa na cobrança de ${payment.studentFullName}`}
                            onClick={() => handleMarkPaid(payment)}
                            className="inline-flex h-8 items-center gap-1 rounded-[3px] border border-emerald-300 bg-emerald-50 px-2.5 text-[11px] font-bold uppercase tracking-wider text-emerald-800 hover:bg-emerald-100 disabled:opacity-40 dark:border-emerald-700/60 dark:bg-emerald-950/40 dark:text-emerald-300"
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            <span>Dar baixa</span>
                          </button>

                          <button
                            type="button"
                            disabled={isBusy}
                            aria-label={`Cancelar cobrança de ${payment.studentFullName}`}
                            onClick={() => handleReopenOrCancel(payment, 'cancel')}
                            className="inline-flex h-8 items-center rounded-[3px] border border-mk-hairline bg-white px-2.5 text-[11px] font-semibold text-mk-stone hover:text-black disabled:opacity-40 dark:border-white/15 dark:bg-mk-elevated dark:text-mk-stone-dark"
                          >
                            Cancelar
                          </button>
                        </>
                      )}

                      {(payment.status === 'PAID' || payment.status === 'CANCELED') && (
                        <button
                          type="button"
                          disabled={isBusy}
                          aria-label={`Reabrir cobrança de ${payment.studentFullName}`}
                          onClick={() => handleReopenOrCancel(payment, 'reopen')}
                          className="inline-flex h-8 items-center gap-1 rounded-[3px] border border-mk-hairline bg-white px-2.5 text-[11px] font-semibold text-mk-stone hover:text-black disabled:opacity-40 dark:border-white/15 dark:bg-mk-elevated dark:text-mk-stone-dark"
                        >
                          <RotateCcw className="h-3 w-3" />
                          <span>Reabrir</span>
                        </button>
                      )}

                      {confirmDeleteId === payment.id ? (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleDelete(payment)}
                          className="inline-flex h-8 items-center rounded-[3px] bg-rose-600 px-2.5 text-[11px] font-bold text-white hover:bg-rose-700"
                        >
                          Confirmar exclusão
                        </button>
                      ) : (
                        <button
                          type="button"
                          disabled={isBusy}
                          aria-label={`Excluir cobrança de ${payment.studentFullName}`}
                          onClick={() => setConfirmDeleteId(payment.id)}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-[3px] border border-rose-200 text-rose-700 hover:bg-rose-50 dark:border-rose-800/50 dark:text-rose-300 dark:hover:bg-rose-950/40"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </section>
      </main>
    </div>
  )
}
