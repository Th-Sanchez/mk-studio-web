import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import {
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  CircleDollarSign,
  MessageCircle,
  Plus,
  QrCode,
  RotateCcw,
  Search,
  Sparkles,
  Trash2,
  UserPlus,
  X,
} from 'lucide-react'
import { AppShell } from '../components/AppShell'
import { PixChargeModal } from '../components/PixChargeModal'
import { ApiError } from '../services/api'
import { clearLocalSession } from '../services/authService'
import {
  PAYMENT_METHOD_LABELS,
  PAYMENT_STATUS_LABELS,
  cancelPayment,
  createPayment,
  deletePayment,
  fetchMonthlyBilling,
  formatCurrencyBRL,
  generateMonthlyBilling,
  fetchStudioPixSettings,
  issuePaymentPix,
  markPaymentPaid,
  parseCurrencyToCents,
  reopenPayment,
  updateStudioPixSettings,
  type GenerateMonthlyBillingResponse,
  type MonthlyBillingSummary,
  type PaymentFilterStatus,
  type PaymentItem,
  type PaymentMethod,
  type PixKeyType,
  type StudioPixSettings,
} from '../services/billingService'
import { fetchStudents } from '../services/studentService'
import type { StudentListItem } from '../types/anamnesis'
import { buildWhatsAppUrl, formatDateBR } from '../utils/formatters'

const INPUT_CLASS =
  'w-full rounded-lg border border-mk-input bg-white px-3 py-2 text-sm text-mk-ink focus:border-mk-ink focus:outline-none dark:border-mk-dark-rule dark:bg-mk-dark-elevated dark:text-mk-ivory dark:focus:border-mk-gold'

const LABEL_CLASS =
  'mb-1 block text-xs font-medium text-mk-muted dark:text-mk-dark-muted'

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

function getPaymentDotClass(payment: PaymentItem): string {
  if (payment.status === 'PAID') return 'bg-mk-emerald'
  if (payment.overdue) return 'bg-mk-crimson'
  if (payment.status === 'CANCELED') return 'bg-mk-muted/60'
  return 'bg-mk-gold'
}

export function BillingPage() {
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()

  const studentFilterId = searchParams.get('studentId') || ''
  const [monthOffset, setMonthOffset] = useState(0)
  const referenceMonth = useMemo(() => getYearMonthWithOffset(monthOffset), [monthOffset])

  const [statusFilter, setStatusFilter] = useState<PaymentFilterStatus>('ALL')
  const [searchQuery, setSearchQuery] = useState('')
  const [summary, setSummary] = useState<MonthlyBillingSummary | null>(null)
  const [students, setStudents] = useState<StudentListItem[]>([])
  const [reloadKey, setReloadKey] = useState(0)
  const requestKey = `${referenceMonth}:${studentFilterId}:${statusFilter}:${reloadKey}`
  const [loadedKey, setLoadedKey] = useState<string | null>(null)
  const loading = loadedKey !== requestKey

  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [feedbackMessage, setFeedbackMessage] = useState<string | null>(null)

  const [showCreateForm, setShowCreateForm] = useState(() => searchParams.get('new') === '1')
  const [selectedStudentId, setSelectedStudentId] = useState(() => studentFilterId)
  const [description, setDescription] = useState('')
  const [amountInput, setAmountInput] = useState('')
  const [dueDate, setDueDate] = useState(() => getDefaultDueDate(getYearMonthWithOffset(0)))
  const [notes, setNotes] = useState('')
  const [creating, setCreating] = useState(false)

  const [methodById, setMethodById] = useState<Record<string, PaymentMethod>>({})
  const [busyPaymentId, setBusyPaymentId] = useState<string | null>(null)
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null)
  const [pixModalPayment, setPixModalPayment] = useState<PaymentItem | null>(null)
  const [copiedPixId, setCopiedPixId] = useState<string | null>(null)
  const [showPixSettings, setShowPixSettings] = useState(false)
  const [pixSettings, setPixSettings] = useState<StudioPixSettings>({
    pixKey: '',
    pixKeyType: 'EMAIL',
    recipientName: '',
    city: '',
    instructions: '',
  })
  const [loadingPixSettings, setLoadingPixSettings] = useState(false)
  const [savingPixSettings, setSavingPixSettings] = useState(false)
  const [batchPreview, setBatchPreview] = useState<GenerateMonthlyBillingResponse | null>(null)
  const [previewingBatch, setPreviewingBatch] = useState(false)
  const [generatingBatch, setGeneratingBatch] = useState(false)

  useEffect(() => {
    let active = true

    async function loadBilling() {
      try {
        const data = await fetchMonthlyBilling({
          referenceMonth,
          studentId: studentFilterId || undefined,
          status: statusFilter,
        })
        if (!active) return
        setSummary(data)
        setErrorMessage(null)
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
        if (active) setLoadedKey(requestKey)
      }
    }

    void loadBilling()
    return () => {
      active = false
    }
  }, [referenceMonth, studentFilterId, statusFilter, requestKey, navigate])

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

  const studentsById = useMemo(
    () => new Map(students.map((student) => [student.id, student])),
    [students],
  )

  const filteredStudentName = useMemo(() => {
    if (!studentFilterId) return null
    return (
      studentsById.get(studentFilterId)?.fullName ??
      summary?.payments.find((p) => p.studentId === studentFilterId)?.studentFullName ??
      'aluno selecionado'
    )
  }, [studentFilterId, studentsById, summary])

  const visiblePayments = useMemo(() => {
    const payments = summary?.payments ?? []
    const term = searchQuery.trim().toLowerCase()
    if (!term) return payments
    return payments.filter(
      (payment) =>
        payment.studentFullName.toLowerCase().includes(term) ||
        payment.description.toLowerCase().includes(term),
    )
  }, [summary, searchQuery])

  const activeStudentsWithoutBilling = useMemo(() => {
    if (loading || !summary || statusFilter !== 'ALL' || studentFilterId) return []
    const billedStudentIds = new Set(
      summary.payments
        .filter((payment) => payment.status !== 'CANCELED')
        .map((payment) => payment.studentId),
    )
    return students.filter(
      (student) => student.status === 'ACTIVE' && !billedStudentIds.has(student.id),
    )
  }, [loading, summary, statusFilter, studentFilterId, students])

  function handlePrefillPayment(student: StudentListItem) {
    setSelectedStudentId(student.id)
    const monthLabel = formatMonthLabel(referenceMonth)
    if (student.monthlyFeeCents && student.billingDueDay) {
      setDescription(`${student.planName || 'Plano Mensal'} — ${monthLabel}`)
      setAmountInput((student.monthlyFeeCents / 100).toFixed(2).replace('.', ','))
      setDueDate(`${referenceMonth}-${String(student.billingDueDay).padStart(2, '0')}`)
    } else {
      setDescription(`Mensalidade ${monthLabel}`)
      setDueDate(getDefaultDueDate(referenceMonth))
    }
    setErrorMessage(null)
    setShowCreateForm(true)
  }

  async function handlePreviewMonthlyBatch() {
    setPreviewingBatch(true)
    setErrorMessage(null)
    setFeedbackMessage(null)
    try {
      const preview = await generateMonthlyBilling({ referenceMonth, dryRun: true })
      setBatchPreview(preview)
    } catch (err) {
      setErrorMessage(
        err instanceof Error
          ? err.message
          : 'Não foi possível gerar a prévia das mensalidades.',
      )
    } finally {
      setPreviewingBatch(false)
    }
  }

  async function handleConfirmMonthlyBatch() {
    setGeneratingBatch(true)
    setErrorMessage(null)
    setFeedbackMessage(null)
    try {
      const result = await generateMonthlyBilling({ referenceMonth, dryRun: false })
      setBatchPreview(null)
      setFeedbackMessage(
        `${result.generatedCount} ${result.generatedCount === 1 ? 'mensalidade gerada' : 'mensalidades geradas'} para ${formatMonthLabel(referenceMonth)}.`,
      )
      setReloadKey((k) => k + 1)
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Não foi possível gerar as mensalidades do mês.',
      )
    } finally {
      setGeneratingBatch(false)
    }
  }

  function clearStudentFilter() {
    const next = new URLSearchParams(searchParams)
    next.delete('studentId')
    setSearchParams(next)
  }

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

  async function handleCopyPix(payment: PaymentItem) {
    if (!payment.pixCopyPaste) return
    try {
      await navigator.clipboard?.writeText(payment.pixCopyPaste)
    } catch {
      // Fallback silencioso
    }
    setCopiedPixId(payment.id)
    window.setTimeout(() => {
      setCopiedPixId((curr) => (curr === payment.id ? null : curr))
    }, 2000)
  }

  async function handleTogglePixSettings() {
    if (showPixSettings) {
      setShowPixSettings(false)
      return
    }
    setShowPixSettings(true)
    setLoadingPixSettings(true)
    setErrorMessage(null)
    try {
      const current = await fetchStudioPixSettings()
      setPixSettings(current)
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Não foi possível carregar a chave Pix do estúdio.',
      )
    } finally {
      setLoadingPixSettings(false)
    }
  }

  async function handleSavePixSettings(e: FormEvent) {
    e.preventDefault()
    setSavingPixSettings(true)
    setErrorMessage(null)
    try {
      const saved = await updateStudioPixSettings(pixSettings)
      setPixSettings(saved)
      setShowPixSettings(false)
      setFeedbackMessage('Chave Pix do estúdio salva com sucesso.')
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Não foi possível salvar a chave Pix do estúdio.',
      )
    } finally {
      setSavingPixSettings(false)
    }
  }

  async function handleIssuePix(payment: PaymentItem) {
    setBusyPaymentId(payment.id)
    setErrorMessage(null)
    try {
      const updated = await issuePaymentPix(payment.id)
      setPixModalPayment(updated)
      setFeedbackMessage(`Pix atualizado para ${updated.studentFullName}.`)
      setReloadKey((k) => k + 1)
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Não foi possível emitir o QR Code Pix.',
      )
    } finally {
      setBusyPaymentId(null)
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
    <AppShell
      breadcrumb="Painel › Financeiro"
      title="Controle de pagamentos"
      subtitle="Mensalidades, cobranças em atraso e baixas do mês."
      headerActions={
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            aria-expanded={showPixSettings}
            onClick={() => void handleTogglePixSettings()}
            className="inline-flex h-9 items-center justify-center gap-1.5 rounded-lg border border-mk-rule bg-white px-3 text-xs font-medium text-mk-ink transition hover:border-mk-gold dark:border-mk-dark-rule dark:bg-mk-dark-elevated dark:text-mk-ivory dark:hover:border-mk-gold"
          >
            <QrCode className="h-3.5 w-3.5 text-mk-gold-text dark:text-mk-gold" aria-hidden="true" />
            <span>Chave Pix</span>
          </button>
          <button
            type="button"
            disabled={previewingBatch || generatingBatch}
            onClick={() => void handlePreviewMonthlyBatch()}
            className="inline-flex h-9 items-center justify-center gap-1.5 rounded-lg border border-mk-rule bg-white px-3 text-xs font-medium text-mk-ink transition hover:border-mk-ink disabled:opacity-50 dark:border-mk-dark-rule dark:bg-mk-dark-elevated dark:text-mk-ivory dark:hover:border-mk-gold"
          >
            <Sparkles className="h-3.5 w-3.5 text-mk-gold" aria-hidden="true" />
            <span>{previewingBatch ? 'Calculando...' : 'Gerar mensalidades do mês'}</span>
          </button>
          <button
            type="button"
            aria-expanded={showCreateForm}
            onClick={() => {
              setDueDate(getDefaultDueDate(referenceMonth))
              setShowCreateForm((prev) => !prev)
            }}
            className="inline-flex h-9 items-center justify-center gap-1.5 rounded-lg bg-mk-ink px-3.5 text-xs font-medium text-white transition hover:bg-mk-ink/90 dark:bg-mk-ivory dark:text-mk-ink dark:hover:bg-white"
          >
            {showCreateForm ? (
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <Plus className="h-3.5 w-3.5 text-mk-gold" aria-hidden="true" />
            )}
            <span>{showCreateForm ? 'Fechar formulário' : 'Nova cobrança'}</span>
          </button>
        </div>
      }
    >
      <div className="space-y-4">
        {showPixSettings && (
          <section
            aria-label="Configuração da chave Pix do estúdio"
            className="rounded-xl border border-mk-rule bg-white p-5 dark:border-mk-dark-rule dark:bg-mk-dark-surface"
          >
            <div className="mb-3 flex items-center justify-between gap-2">
              <div>
                <h3 className="flex items-center gap-2 font-display text-base font-medium text-mk-ink dark:text-mk-ivory">
                  <QrCode className="h-4 w-4 text-mk-gold" aria-hidden="true" />
                  Chave Pix do estúdio
                </h3>
                <p className="text-xs text-mk-muted dark:text-mk-dark-muted">
                  Usada para gerar o QR Code e o Pix Copia e Cola diretamente nas cobranças.
                </p>
              </div>
              <button
                type="button"
                aria-label="Fechar configuração Pix"
                onClick={() => setShowPixSettings(false)}
                className="rounded-lg p-1 text-mk-muted hover:text-mk-ink dark:text-mk-dark-muted dark:hover:text-mk-ivory"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            {loadingPixSettings ? (
              <p className="text-xs text-mk-muted dark:text-mk-dark-muted">Carregando...</p>
            ) : (
              <form onSubmit={handleSavePixSettings} className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label htmlFor="pix-settings-type" className={LABEL_CLASS}>
                    Tipo de chave
                  </label>
                  <select
                    id="pix-settings-type"
                    value={pixSettings.pixKeyType}
                    onChange={(e) =>
                      setPixSettings((prev) => ({
                        ...prev,
                        pixKeyType: e.target.value as PixKeyType,
                      }))
                    }
                    className={INPUT_CLASS}
                  >
                    <option value="EMAIL">E-mail</option>
                    <option value="CPF">CPF</option>
                    <option value="CNPJ">CNPJ</option>
                    <option value="PHONE">Telefone</option>
                    <option value="RANDOM">Chave aleatória</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="pix-settings-key" className={LABEL_CLASS}>
                    Chave Pix
                  </label>
                  <input
                    id="pix-settings-key"
                    type="text"
                    required
                    maxLength={140}
                    value={pixSettings.pixKey}
                    onChange={(e) =>
                      setPixSettings((prev) => ({ ...prev, pixKey: e.target.value }))
                    }
                    placeholder="sua@chavepix.com.br"
                    className={INPUT_CLASS}
                  />
                </div>

                <div>
                  <label htmlFor="pix-settings-recipient" className={LABEL_CLASS}>
                    Nome do recebedor
                  </label>
                  <input
                    id="pix-settings-recipient"
                    type="text"
                    required
                    maxLength={80}
                    value={pixSettings.recipientName}
                    onChange={(e) =>
                      setPixSettings((prev) => ({ ...prev, recipientName: e.target.value }))
                    }
                    placeholder="MK STUDIO PERSONAL"
                    className={INPUT_CLASS}
                  />
                </div>

                <div>
                  <label htmlFor="pix-settings-city" className={LABEL_CLASS}>
                    Cidade
                  </label>
                  <input
                    id="pix-settings-city"
                    type="text"
                    required
                    maxLength={40}
                    value={pixSettings.city}
                    onChange={(e) =>
                      setPixSettings((prev) => ({ ...prev, city: e.target.value }))
                    }
                    placeholder="PIRACAIA"
                    className={INPUT_CLASS}
                  />
                </div>

                <div className="sm:col-span-2">
                  <label htmlFor="pix-settings-instructions" className={LABEL_CLASS}>
                    Instruções ao aluno (opcional)
                  </label>
                  <input
                    id="pix-settings-instructions"
                    type="text"
                    maxLength={300}
                    value={pixSettings.instructions}
                    onChange={(e) =>
                      setPixSettings((prev) => ({ ...prev, instructions: e.target.value }))
                    }
                    placeholder="Após realizar o Pix, envie o comprovante ao estúdio."
                    className={INPUT_CLASS}
                  />
                </div>

                <div className="flex justify-end gap-2 sm:col-span-2">
                  <button
                    type="button"
                    onClick={() => setShowPixSettings(false)}
                    className="h-9 rounded-lg border border-mk-rule px-3 text-xs font-medium text-mk-muted hover:text-mk-ink dark:border-mk-dark-rule dark:text-mk-dark-muted"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    disabled={savingPixSettings}
                    className="h-9 rounded-lg bg-mk-ink px-4 text-xs font-medium text-white transition hover:bg-mk-ink/90 disabled:opacity-60 dark:bg-mk-ivory dark:text-mk-ink"
                  >
                    {savingPixSettings ? 'Salvando...' : 'Salvar chave Pix'}
                  </button>
                </div>
              </form>
            )}
          </section>
        )}

        {studentFilterId && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-mk-gold/40 bg-mk-gold/5 px-4 py-2.5 text-xs text-mk-ink dark:border-mk-gold/30 dark:bg-mk-dark-surface dark:text-mk-ivory">
            <span>
              Filtrando cobranças de{' '}
              <strong className="font-medium">{filteredStudentName}</strong>.
            </span>
            <button
              type="button"
              onClick={clearStudentFilter}
              className="font-medium text-mk-gold-text hover:underline dark:text-mk-gold"
            >
              Mostrar todos
            </button>
          </div>
        )}

        {errorMessage && (
          <div
            role="alert"
            className="rounded-xl border border-mk-crimson/30 bg-mk-crimson/5 px-4 py-3 text-sm text-mk-crimson dark:border-mk-crimson/40 dark:bg-mk-crimson/10"
          >
            {errorMessage}
          </div>
        )}

        {feedbackMessage && (
          <div
            role="status"
            className="rounded-xl border border-mk-emerald/30 bg-mk-emerald/5 px-4 py-3 text-sm text-mk-emerald dark:border-mk-emerald/40 dark:bg-mk-emerald/10"
          >
            {feedbackMessage}
          </div>
        )}

        {batchPreview && (
          <section
            aria-label="Prévia da geração de mensalidades"
            className="rounded-xl border border-mk-gold/40 bg-white p-5 dark:border-mk-gold/30 dark:bg-mk-dark-surface"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-mk-rule pb-3 dark:border-mk-dark-rule">
              <div className="flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-mk-gold" aria-hidden="true" />
                <h3 className="font-display text-base font-medium text-mk-ink dark:text-mk-ivory">
                  Prévia — {formatMonthLabel(batchPreview.referenceMonth)}
                </h3>
              </div>
              <button
                type="button"
                aria-label="Fechar prévia"
                onClick={() => setBatchPreview(null)}
                className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-mk-rule text-mk-muted hover:text-mk-ink dark:border-mk-dark-rule dark:text-mk-dark-muted"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>

            <div className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
              <div className="rounded-lg border border-mk-rule bg-mk-paper p-3 dark:border-mk-dark-rule dark:bg-mk-dark-elevated">
                <p className="text-[11px] text-mk-muted dark:text-mk-dark-muted">Elegíveis</p>
                <p className="mt-0.5 font-mono text-lg font-medium text-mk-ink dark:text-mk-ivory">
                  {batchPreview.eligibleCount}
                </p>
              </div>
              <div className="rounded-lg border border-mk-rule bg-mk-paper p-3 dark:border-mk-dark-rule dark:bg-mk-dark-elevated">
                <p className="text-[11px] text-mk-muted dark:text-mk-dark-muted">Total previsto</p>
                <p className="mt-0.5 font-mono text-lg font-medium text-mk-ink dark:text-mk-ivory">
                  {formatCurrencyBRL(batchPreview.totalAmountCents)}
                </p>
              </div>
              <div className="rounded-lg border border-mk-rule bg-mk-paper p-3 dark:border-mk-dark-rule dark:bg-mk-dark-elevated">
                <p className="text-[11px] text-mk-muted dark:text-mk-dark-muted">Já cobrados</p>
                <p className="mt-0.5 font-mono text-lg font-medium text-mk-emerald">
                  {batchPreview.alreadyBilledCount}
                </p>
              </div>
              <div className="rounded-lg border border-mk-rule bg-mk-paper p-3 dark:border-mk-dark-rule dark:bg-mk-dark-elevated">
                <p className="text-[11px] text-mk-muted dark:text-mk-dark-muted">
                  Sem plano configurado
                </p>
                <p className="mt-0.5 font-mono text-lg font-medium text-mk-muted dark:text-mk-dark-muted">
                  {batchPreview.missingPlanCount}
                </p>
              </div>
            </div>

            {batchPreview.candidates.length > 0 ? (
              <>
                <ul className="mt-3 divide-y divide-mk-rule dark:divide-mk-dark-rule">
                  {batchPreview.candidates.map((candidate) => (
                    <li
                      key={candidate.studentId}
                      className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-xs"
                    >
                      <div>
                        <Link
                          to={`/alunos/${candidate.studentId}?tab=billing`}
                          className="font-medium text-mk-ink hover:text-mk-gold-text dark:text-mk-ivory dark:hover:text-mk-gold"
                        >
                          {candidate.studentFullName}
                        </Link>
                        <span className="ml-2 text-mk-muted dark:text-mk-dark-muted">
                          {candidate.planName} · Venc.{' '}
                          <span className="font-mono">{formatDateBR(candidate.dueDate)}</span>
                        </span>
                      </div>
                      <span className="font-mono font-medium text-mk-ink dark:text-mk-ivory">
                        {formatCurrencyBRL(candidate.amountCents)}
                      </span>
                    </li>
                  ))}
                </ul>

                <div className="mt-4 flex items-center justify-end gap-2 border-t border-mk-rule pt-3 dark:border-mk-dark-rule">
                  <button
                    type="button"
                    onClick={() => setBatchPreview(null)}
                    className="inline-flex h-9 items-center rounded-lg border border-mk-rule bg-white px-3.5 text-xs font-medium text-mk-muted hover:text-mk-ink dark:border-mk-dark-rule dark:bg-mk-dark-elevated dark:text-mk-dark-muted"
                  >
                    Fechar
                  </button>
                  <button
                    type="button"
                    disabled={generatingBatch}
                    onClick={() => void handleConfirmMonthlyBatch()}
                    className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-mk-ink px-4 text-xs font-medium text-white transition hover:bg-mk-ink/90 disabled:opacity-50 dark:bg-mk-ivory dark:text-mk-ink"
                  >
                    <Check className="h-3.5 w-3.5 text-mk-gold" aria-hidden="true" />
                    <span>
                      {generatingBatch
                        ? 'Gerando...'
                        : `Confirmar geração (${batchPreview.eligibleCount})`}
                    </span>
                  </button>
                </div>
              </>
            ) : (
              <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-lg bg-mk-surface/50 px-3.5 py-3 text-xs text-mk-muted dark:bg-mk-dark-elevated/60 dark:text-mk-dark-muted">
                <span>
                  Nenhuma mensalidade pendente para geração neste mês. Configure o plano mensal no
                  dossiê dos alunos ativos que ainda não possuem plano.
                </span>
                <button
                  type="button"
                  onClick={() => setBatchPreview(null)}
                  className="font-medium text-mk-ink hover:underline dark:text-mk-ivory"
                >
                  Fechar
                </button>
              </div>
            )}
          </section>
        )}

        {showCreateForm && (
          <section className="rounded-xl border border-mk-rule bg-white p-5 dark:border-mk-dark-rule dark:bg-mk-dark-surface">
            <div className="mb-4 flex items-center justify-between border-b border-mk-rule pb-3 dark:border-mk-dark-rule">
              <h3 className="flex items-center gap-2 font-display text-base font-medium text-mk-ink dark:text-mk-ivory">
                <CircleDollarSign className="h-4 w-4 text-mk-gold" aria-hidden="true" />
                Registrar nova cobrança
              </h3>
              <button
                type="button"
                aria-label="Cancelar formulário"
                onClick={() => setShowCreateForm(false)}
                className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-mk-rule text-mk-muted hover:text-mk-ink dark:border-mk-dark-rule dark:text-mk-dark-muted dark:hover:text-mk-ivory"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>

            <form onSubmit={handleCreatePayment} className="grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label htmlFor="billing-student" className={LABEL_CLASS}>
                  Aluno
                </label>
                <select
                  id="billing-student"
                  required
                  value={selectedStudentId}
                  onChange={(e) => setSelectedStudentId(e.target.value)}
                  className={INPUT_CLASS}
                >
                  <option value="">Selecione um aluno...</option>
                  {students.map((student) => (
                    <option key={student.id} value={student.id}>
                      {student.fullName}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="billing-description" className={LABEL_CLASS}>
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
                  className={INPUT_CLASS}
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="billing-amount" className={LABEL_CLASS}>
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
                    className={INPUT_CLASS}
                  />
                </div>
                <div>
                  <label htmlFor="billing-due-date" className={LABEL_CLASS}>
                    Vencimento
                  </label>
                  <input
                    id="billing-due-date"
                    type="date"
                    required
                    value={dueDate}
                    onChange={(e) => setDueDate(e.target.value)}
                    className={INPUT_CLASS}
                  />
                </div>
              </div>

              <div className="sm:col-span-2">
                <label htmlFor="billing-notes" className={LABEL_CLASS}>
                  Observações (opcional)
                </label>
                <input
                  id="billing-notes"
                  type="text"
                  maxLength={1000}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Ex.: Plano trimestral com vencimento dia 10"
                  className={INPUT_CLASS}
                />
              </div>

              <div className="flex items-center justify-end gap-2 sm:col-span-2">
                <button
                  type="button"
                  onClick={() => setShowCreateForm(false)}
                  className="inline-flex h-9 items-center rounded-lg border border-mk-rule bg-white px-3.5 text-xs font-medium text-mk-muted transition hover:text-mk-ink dark:border-mk-dark-rule dark:bg-mk-dark-elevated dark:text-mk-dark-muted dark:hover:text-mk-ivory"
                >
                  Cancelar
                </button>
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
          </section>
        )}

        <section className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-xl border border-mk-rule bg-white p-4 dark:border-mk-dark-rule dark:bg-mk-dark-surface">
            <div className="flex items-center gap-2 text-xs text-mk-muted dark:text-mk-dark-muted">
              <span className="h-1.5 w-1.5 rounded-full bg-mk-emerald" aria-hidden="true" />
              <span>Recebido</span>
            </div>
            <p className="mt-2 font-mono text-xl font-medium text-mk-ink sm:text-2xl dark:text-mk-ivory">
              {formatCurrencyBRL(summary?.receivedAmountCents ?? 0)}
            </p>
          </div>
          <div className="rounded-xl border border-mk-rule bg-white p-4 dark:border-mk-dark-rule dark:bg-mk-dark-surface">
            <div className="flex items-center gap-2 text-xs text-mk-muted dark:text-mk-dark-muted">
              <span className="h-1.5 w-1.5 rounded-full bg-mk-gold" aria-hidden="true" />
              <span>A receber</span>
            </div>
            <p className="mt-2 font-mono text-xl font-medium text-mk-ink sm:text-2xl dark:text-mk-ivory">
              {formatCurrencyBRL(summary?.pendingAmountCents ?? 0)}
            </p>
          </div>
          <div className="rounded-xl border border-mk-rule bg-white p-4 dark:border-mk-dark-rule dark:bg-mk-dark-surface">
            <div className="flex items-center gap-2 text-xs text-mk-muted dark:text-mk-dark-muted">
              <span className="h-1.5 w-1.5 rounded-full bg-mk-crimson" aria-hidden="true" />
              <span>Em atraso</span>
            </div>
            <p className="mt-2 font-mono text-xl font-medium text-mk-ink sm:text-2xl dark:text-mk-ivory">
              {formatCurrencyBRL(summary?.overdueAmountCents ?? 0)}
            </p>
          </div>
          <div className="rounded-xl border border-mk-rule bg-white p-4 dark:border-mk-dark-rule dark:bg-mk-dark-surface">
            <div className="flex items-center gap-2 text-xs text-mk-muted dark:text-mk-dark-muted">
              <span className="h-1.5 w-1.5 rounded-full bg-mk-ink/30 dark:bg-mk-ivory/40" aria-hidden="true" />
              <span>Previsto no mês</span>
            </div>
            <p className="mt-2 font-mono text-xl font-medium text-mk-ink sm:text-2xl dark:text-mk-ivory">
              {formatCurrencyBRL(summary?.expectedAmountCents ?? 0)}
            </p>
          </div>
        </section>

        {activeStudentsWithoutBilling.length > 0 && (
          <section className="rounded-xl border border-mk-rule bg-white p-5 dark:border-mk-dark-rule dark:bg-mk-dark-surface">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-mk-rule pb-3 dark:border-mk-dark-rule">
              <div className="flex items-center gap-2">
                <UserPlus className="h-4 w-4 text-mk-gold" aria-hidden="true" />
                <h3 className="font-display text-sm font-medium text-mk-ink dark:text-mk-ivory">
                  Alunos ativos sem cobrança neste mês
                </h3>
                <span className="rounded-md bg-mk-surface px-1.5 py-0.5 font-mono text-[10px] text-mk-muted dark:bg-mk-dark-elevated dark:text-mk-dark-muted">
                  {activeStudentsWithoutBilling.length}
                </span>
              </div>
              <span className="text-xs text-mk-muted dark:text-mk-dark-muted">
                {formatMonthLabel(referenceMonth)}
              </span>
            </div>

            <div className="mt-3 divide-y divide-mk-rule dark:divide-mk-dark-rule">
              {activeStudentsWithoutBilling.map((student) => (
                <div
                  key={student.id}
                  className="flex flex-wrap items-center justify-between gap-2 py-2.5 first:pt-0 last:pb-0"
                >
                  <div>
                    <Link
                      to={`/alunos/${student.id}?tab=billing`}
                      className="text-sm font-medium text-mk-ink hover:text-mk-gold-text dark:text-mk-ivory dark:hover:text-mk-gold"
                    >
                      {student.fullName}
                    </Link>
                    {student.monthlyFeeCents && student.billingDueDay ? (
                      <p className="font-mono text-[11px] text-mk-muted dark:text-mk-dark-muted">
                        {student.planName || 'Plano Mensal'} ·{' '}
                        {formatCurrencyBRL(student.monthlyFeeCents)} · dia {student.billingDueDay}
                      </p>
                    ) : student.intendedWeeklyFrequency ? (
                      <p className="font-mono text-[11px] text-mk-muted dark:text-mk-dark-muted">
                        {student.intendedWeeklyFrequency}x/semana
                      </p>
                    ) : null}
                  </div>
                  <button
                    type="button"
                    aria-label={`Lançar cobrança para ${student.fullName}`}
                    onClick={() => handlePrefillPayment(student)}
                    className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-mk-rule bg-white px-2.5 text-xs font-medium text-mk-ink transition hover:border-mk-ink dark:border-mk-dark-rule dark:bg-mk-dark-elevated dark:text-mk-ivory dark:hover:border-mk-gold"
                  >
                    <Plus className="h-3.5 w-3.5 text-mk-gold" aria-hidden="true" />
                    <span>Lançar cobrança</span>
                  </button>
                </div>
              ))}
            </div>
          </section>
        )}

        <div className="flex flex-col gap-3 rounded-xl border border-mk-rule bg-white p-3.5 dark:border-mk-dark-rule dark:bg-mk-dark-surface">
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setMonthOffset((m) => m - 1)}
                aria-label="Mês anterior"
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-mk-rule text-mk-ink transition hover:border-mk-ink dark:border-mk-dark-rule dark:text-mk-ivory dark:hover:border-mk-gold"
              >
                <ChevronLeft className="h-4 w-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => setMonthOffset(0)}
                className="inline-flex h-8 items-center rounded-lg border border-mk-rule px-3 text-xs font-medium text-mk-ink transition hover:border-mk-ink dark:border-mk-dark-rule dark:text-mk-ivory dark:hover:border-mk-gold"
              >
                Mês atual
              </button>
              <button
                type="button"
                onClick={() => setMonthOffset((m) => m + 1)}
                aria-label="Próximo mês"
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-mk-rule text-mk-ink transition hover:border-mk-ink dark:border-mk-dark-rule dark:text-mk-ivory dark:hover:border-mk-gold"
              >
                <ChevronRight className="h-4 w-4" aria-hidden="true" />
              </button>
              <span className="ml-1 text-xs font-medium text-mk-ink dark:text-mk-ivory">
                {formatMonthLabel(referenceMonth)}
              </span>
            </div>

            <div className="relative w-full sm:w-72">
              <Search
                aria-hidden="true"
                className="pointer-events-none absolute left-3 top-2 h-4 w-4 text-mk-muted dark:text-mk-dark-muted"
              />
              <input
                type="search"
                aria-label="Buscar cobrança por aluno ou descrição"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Buscar por aluno ou descrição..."
                className="h-8 w-full rounded-lg border border-mk-rule bg-white pl-9 pr-3 text-xs text-mk-ink placeholder:text-mk-muted/70 focus:border-mk-ink focus:outline-none dark:border-mk-dark-rule dark:bg-mk-dark-elevated dark:text-mk-ivory dark:placeholder:text-mk-dark-muted/70 dark:focus:border-mk-gold"
              />
            </div>
          </div>

          <div
            role="group"
            aria-label="Filtrar por situação da cobrança"
            className="flex flex-wrap gap-1.5 border-t border-mk-rule pt-3 dark:border-mk-dark-rule"
          >
            {(
              [
                { key: 'ALL', label: 'Todas', dot: null },
                { key: 'PENDING', label: 'Pendentes', dot: 'bg-mk-gold' },
                { key: 'OVERDUE', label: 'Em atraso', dot: 'bg-mk-crimson' },
                { key: 'PAID', label: 'Pagas', dot: 'bg-mk-emerald' },
                { key: 'CANCELED', label: 'Canceladas', dot: 'bg-mk-muted/60' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.key}
                type="button"
                aria-pressed={statusFilter === opt.key}
                onClick={() => setStatusFilter(opt.key)}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-medium transition ${
                  statusFilter === opt.key
                    ? 'border-mk-ink bg-mk-ink text-white dark:border-mk-ivory dark:bg-mk-ivory dark:text-mk-ink'
                    : 'border-mk-rule bg-white text-mk-muted hover:border-mk-ink/40 hover:text-mk-ink dark:border-mk-dark-rule dark:bg-mk-dark-elevated/40 dark:text-mk-dark-muted dark:hover:text-mk-ivory'
                }`}
              >
                {opt.dot && (
                  <span className={`h-1.5 w-1.5 rounded-full ${opt.dot}`} aria-hidden="true" />
                )}
                <span>{opt.label}</span>
              </button>
            ))}
          </div>
        </div>

        <section className="rounded-xl border border-mk-rule bg-white p-5 dark:border-mk-dark-rule dark:bg-mk-dark-surface">
          {loading ? (
            <p className="text-sm text-mk-muted dark:text-mk-dark-muted">
              Carregando cobranças...
            </p>
          ) : visiblePayments.length === 0 ? (
            <p className="py-6 text-center text-sm text-mk-muted dark:text-mk-dark-muted">
              Nenhuma cobrança encontrada para este filtro.
            </p>
          ) : (
            <div className="divide-y divide-mk-rule dark:divide-mk-dark-rule">
              {visiblePayments.map((payment) => {
                const isBusy = busyPaymentId === payment.id
                const selectedMethod = methodById[payment.id] || 'PIX'
                const whatsappHref = payment.studentPhone
                  ? buildWhatsAppUrl(
                      payment.studentPhone,
                      payment.status === 'PAID'
                        ? `Olá, ${payment.studentFullName}! Confirmamos o recebimento de "${payment.description}" (${formatCurrencyBRL(payment.amountCents)}). Obrigado!`
                        : `Olá, ${payment.studentFullName}! Lembrete da cobrança "${payment.description}" (${formatCurrencyBRL(payment.amountCents)}) com vencimento em ${formatDateBR(payment.dueDate)}.`,
                    )
                  : null

                return (
                  <div
                    key={payment.id}
                    className="flex flex-col justify-between gap-3 py-4 first:pt-0 last:pb-0 lg:flex-row lg:items-center"
                  >
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2.5">
                        <span className="font-mono text-base font-medium text-mk-ink dark:text-mk-ivory">
                          {formatCurrencyBRL(payment.amountCents)}
                        </span>
                        <span className="inline-flex items-center gap-1.5 text-xs text-mk-muted dark:text-mk-dark-muted">
                          <span
                            className={`h-1.5 w-1.5 rounded-full ${getPaymentDotClass(payment)}`}
                            aria-hidden="true"
                          />
                          {payment.overdue ? 'Em atraso' : PAYMENT_STATUS_LABELS[payment.status]}
                        </span>
                        {payment.paymentMethod && (
                          <span className="text-xs text-mk-muted dark:text-mk-dark-muted">
                            · {PAYMENT_METHOD_LABELS[payment.paymentMethod]}
                          </span>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-x-2 text-sm">
                        <Link
                          to={`/alunos/${payment.studentId}?tab=billing`}
                          className="font-display font-medium text-mk-ink hover:text-mk-gold-text dark:text-mk-ivory dark:hover:text-mk-gold"
                        >
                          {payment.studentFullName}
                        </Link>
                        <span className="text-xs text-mk-muted dark:text-mk-dark-muted">
                          — {payment.description} · Vencimento{' '}
                          <span className="font-mono">{formatDateBR(payment.dueDate)}</span>
                        </span>
                      </div>

                      {payment.notes && (
                        <p className="text-xs text-mk-muted dark:text-mk-dark-muted">
                          {payment.notes}
                        </p>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                      {payment.status === 'PENDING' && (
                        <>
                          {payment.pixCopyPaste && (
                            <button
                              type="button"
                              onClick={() => void handleCopyPix(payment)}
                              aria-label={`Copiar Pix de ${payment.studentFullName}`}
                              className="inline-flex h-8 items-center gap-1 rounded-lg border border-mk-rule bg-white px-2.5 text-xs font-medium text-mk-ink transition hover:border-mk-gold disabled:opacity-40 dark:border-mk-dark-rule dark:bg-mk-dark-elevated dark:text-mk-ivory"
                            >
                              {copiedPixId === payment.id ? (
                                <Check className="h-3.5 w-3.5 text-mk-emerald" aria-hidden="true" />
                              ) : (
                                <QrCode className="h-3.5 w-3.5 text-mk-gold-text dark:text-mk-gold" aria-hidden="true" />
                              )}
                              <span>{copiedPixId === payment.id ? 'Copiado' : 'Copiar Pix'}</span>
                            </button>
                          )}

                          <button
                            type="button"
                            disabled={isBusy}
                            aria-label={`QR Code Pix de ${payment.studentFullName}`}
                            onClick={() => {
                              if (payment.pixCopyPaste) {
                                setPixModalPayment(payment)
                              } else {
                                void handleIssuePix(payment)
                              }
                            }}
                            className="inline-flex h-8 items-center gap-1 rounded-lg border border-mk-rule bg-white px-2.5 text-xs font-medium text-mk-ink transition hover:border-mk-gold disabled:opacity-40 dark:border-mk-dark-rule dark:bg-mk-dark-elevated dark:text-mk-ivory"
                          >
                            <QrCode className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>{payment.pixCopyPaste ? 'QR Code' : 'Gerar Pix'}</span>
                          </button>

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
                            className="h-8 rounded-lg border border-mk-rule bg-white px-2 text-xs text-mk-ink dark:border-mk-dark-rule dark:bg-mk-dark-elevated dark:text-mk-ivory"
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
                            className="inline-flex h-8 items-center gap-1 rounded-lg border border-mk-rule bg-white px-2.5 text-xs font-medium text-mk-emerald transition hover:border-mk-emerald/50 disabled:opacity-40 dark:border-mk-dark-rule dark:bg-mk-dark-elevated"
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Dar baixa</span>
                          </button>

                          {whatsappHref && (
                            <a
                              href={whatsappHref}
                              target="_blank"
                              rel="noreferrer"
                              aria-label={`Enviar lembrete via WhatsApp para ${payment.studentFullName}`}
                              className="inline-flex h-8 items-center gap-1 rounded-lg border border-mk-rule bg-white px-2.5 text-xs font-medium text-mk-emerald transition hover:border-mk-emerald/50 dark:border-mk-dark-rule dark:bg-mk-dark-elevated"
                            >
                              <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>WhatsApp</span>
                            </a>
                          )}

                          <button
                            type="button"
                            disabled={isBusy}
                            aria-label={`Cancelar cobrança de ${payment.studentFullName}`}
                            onClick={() => handleReopenOrCancel(payment, 'cancel')}
                            className="inline-flex h-8 items-center rounded-lg border border-mk-rule bg-white px-2.5 text-xs font-medium text-mk-muted transition hover:border-mk-ink hover:text-mk-ink disabled:opacity-40 dark:border-mk-dark-rule dark:bg-mk-dark-elevated dark:text-mk-dark-muted"
                          >
                            Cancelar
                          </button>
                        </>
                      )}

                      {payment.status === 'PAID' && whatsappHref && (
                        <a
                          href={whatsappHref}
                          target="_blank"
                          rel="noreferrer"
                          aria-label={`Enviar recibo via WhatsApp para ${payment.studentFullName}`}
                          className="inline-flex h-8 items-center gap-1 rounded-lg border border-mk-rule bg-white px-2.5 text-xs font-medium text-mk-emerald transition hover:border-mk-emerald/50 dark:border-mk-dark-rule dark:bg-mk-dark-elevated"
                        >
                          <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Recibo</span>
                        </a>
                      )}

                      {(payment.status === 'PAID' || payment.status === 'CANCELED') && (
                        <button
                          type="button"
                          disabled={isBusy}
                          aria-label={`Reabrir cobrança de ${payment.studentFullName}`}
                          onClick={() => handleReopenOrCancel(payment, 'reopen')}
                          className="inline-flex h-8 items-center gap-1 rounded-lg border border-mk-rule bg-white px-2.5 text-xs font-medium text-mk-muted transition hover:border-mk-ink hover:text-mk-ink disabled:opacity-40 dark:border-mk-dark-rule dark:bg-mk-dark-elevated dark:text-mk-dark-muted"
                        >
                          <RotateCcw className="h-3 w-3" aria-hidden="true" />
                          <span>Reabrir</span>
                        </button>
                      )}

                      {confirmDeleteId === payment.id ? (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleDelete(payment)}
                          className="inline-flex h-8 items-center rounded-lg bg-mk-crimson px-2.5 text-xs font-medium text-white hover:bg-mk-crimson/90"
                        >
                          Confirmar exclusão
                        </button>
                      ) : (
                        <button
                          type="button"
                          disabled={isBusy}
                          aria-label={`Excluir cobrança de ${payment.studentFullName}`}
                          onClick={() => setConfirmDeleteId(payment.id)}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-mk-rule text-mk-crimson transition hover:border-mk-crimson/50 dark:border-mk-dark-rule"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      )}
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </section>
      </div>

      {pixModalPayment && (
        <PixChargeModal
          title={pixModalPayment.description}
          subtitle={pixModalPayment.studentFullName}
          amountCents={pixModalPayment.amountCents}
          pixCopyPaste={pixModalPayment.pixCopyPaste}
          pixQrCodeDataUrl={pixModalPayment.pixQrCodeDataUrl}
          renewing={busyPaymentId === pixModalPayment.id}
          onRenew={() => handleIssuePix(pixModalPayment)}
          onClose={() => setPixModalPayment(null)}
        />
      )}
    </AppShell>
  )
}
