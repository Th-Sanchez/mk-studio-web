import { useState, type FormEvent } from 'react'
import { Ban, Check, Package, Plus, SlidersHorizontal, TicketCheck, X } from 'lucide-react'
import { formatCurrencyBRL, parseCurrencyToCents } from '../../services/billingService'
import {
  CREDIT_TX_TYPE_LABELS,
  PACKAGE_STATUS_LABELS,
  type AdjustCreditsPayload,
  type CreateSessionPackagePayload,
  type SessionPackageItem,
  type SessionPackageStatus,
  type StudentCreditsSummary,
} from '../../services/creditsService'
import { formatDateBR, formatDateTimeBR } from '../../utils/formatters'
import { INPUT_CLASS, LABEL_CLASS } from './constants'

interface StudentCreditsSectionProps {
  summary: StudentCreditsSummary | null
  readOnly?: boolean
  onCreatePackage: (payload: CreateSessionPackagePayload) => Promise<void>
  onCancelPackage: (pkg: SessionPackageItem) => Promise<void>
  onAdjustCredits: (payload: AdjustCreditsPayload) => Promise<void>
}

const PACKAGE_STATUS_BADGE: Record<SessionPackageStatus, string> = {
  ACTIVE:
    'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-200',
  EXHAUSTED:
    'border-mk-rule bg-mk-surface text-mk-muted dark:border-mk-dark-rule dark:bg-mk-dark-elevated dark:text-mk-dark-muted',
  EXPIRED:
    'border-amber-200 bg-amber-50 text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-200',
  CANCELED:
    'border-rose-200 bg-rose-50 text-rose-800 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-200',
}

export function StudentCreditsSection({
  summary,
  readOnly = false,
  onCreatePackage,
  onCancelPackage,
  onAdjustCredits,
}: StudentCreditsSectionProps) {
  const [showPackageForm, setShowPackageForm] = useState(false)
  const [showAdjustForm, setShowAdjustForm] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [cancelingId, setCancelingId] = useState<string | null>(null)
  const [formError, setFormError] = useState<string | null>(null)

  // Package form fields
  const [pkgName, setPkgName] = useState('')
  const [pkgCredits, setPkgCredits] = useState('10')
  const [pkgPriceInput, setPkgPriceInput] = useState('')
  const [pkgExpiresAt, setPkgExpiresAt] = useState('')
  const [pkgNotes, setPkgNotes] = useState('')

  // Adjust form fields
  const [adjustDirection, setAdjustDirection] = useState<'credit' | 'debit'>('credit')
  const [adjustAmount, setAdjustAmount] = useState('1')
  const [adjustReason, setAdjustReason] = useState('')

  async function handleSubmitPackage(e: FormEvent) {
    e.preventDefault()
    setFormError(null)
    const creditsNum = Number(pkgCredits)
    if (!Number.isInteger(creditsNum) || creditsNum < 1 || creditsNum > 500) {
      setFormError('Informe uma quantidade de aulas válida entre 1 e 500.')
      return
    }
    let priceCents: number | null = null
    if (pkgPriceInput.trim()) {
      priceCents = parseCurrencyToCents(pkgPriceInput)
      if (!priceCents) {
        setFormError('Informe um valor válido maior que zero (ex.: 1.200,00).')
        return
      }
    }

    setSubmitting(true)
    try {
      await onCreatePackage({
        name: pkgName.trim(),
        totalCredits: creditsNum,
        priceCents,
        expiresAt: pkgExpiresAt || null,
        notes: pkgNotes.trim() || null,
      })
      setPkgName('')
      setPkgCredits('10')
      setPkgPriceInput('')
      setPkgExpiresAt('')
      setPkgNotes('')
      setShowPackageForm(false)
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Erro ao criar pacote.')
    } finally {
      setSubmitting(false)
    }
  }

  async function handleSubmitAdjust(e: FormEvent) {
    e.preventDefault()
    setFormError(null)
    const amountNum = Number(adjustAmount)
    if (!Number.isInteger(amountNum) || amountNum < 1 || amountNum > 100) {
      setFormError('Informe uma quantidade entre 1 e 100.')
      return
    }
    const delta = adjustDirection === 'credit' ? amountNum : -amountNum
    setSubmitting(true)
    try {
      await onAdjustCredits({
        delta,
        reason: adjustReason.trim(),
      })
      setAdjustAmount('1')
      setAdjustReason('')
      setShowAdjustForm(false)
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Erro ao ajustar créditos.')
    } finally {
      setSubmitting(false)
    }
  }

  async function handleCancel(pkg: SessionPackageItem) {
    setFormError(null)
    setCancelingId(pkg.id)
    try {
      await onCancelPackage(pkg)
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Erro ao cancelar pacote.')
    } finally {
      setCancelingId(null)
    }
  }

  const totalAvailable = summary?.totalAvailableCredits ?? 0
  const packageCredits = summary?.packageCreditsRemaining ?? 0
  const makeupCredits = summary?.makeupCreditsRemaining ?? 0
  const noticeHours = summary?.cancellationNoticeHours ?? 12
  const packages = summary?.packages ?? []
  const transactions = summary?.transactions ?? []

  return (
    <section
      aria-label="Pacotes e créditos de aula"
      className="space-y-4 rounded-xl border border-mk-rule bg-white p-5 dark:border-mk-dark-rule dark:bg-mk-dark-surface"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-mk-rule pb-3 dark:border-mk-dark-rule">
        <div className="flex items-center gap-2">
          <TicketCheck className="h-4 w-4 text-mk-gold" aria-hidden="true" />
          <h3 className="font-display text-base font-medium text-mk-ink dark:text-mk-ivory">
            Pacotes e Créditos de Aula
          </h3>
        </div>

        {!readOnly && (
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              aria-expanded={showAdjustForm}
              onClick={() => {
                setShowAdjustForm((prev) => !prev)
                setShowPackageForm(false)
                setFormError(null)
              }}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-mk-rule bg-white px-2.5 text-xs font-medium text-mk-ink transition hover:bg-mk-surface dark:border-mk-dark-rule dark:bg-mk-dark-elevated dark:text-mk-ivory"
            >
              {showAdjustForm ? (
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <SlidersHorizontal className="h-3.5 w-3.5 text-mk-gold" aria-hidden="true" />
              )}
              <span>Ajustar reposição</span>
            </button>

            <button
              type="button"
              aria-expanded={showPackageForm}
              onClick={() => {
                setShowPackageForm((prev) => !prev)
                setShowAdjustForm(false)
                setFormError(null)
              }}
              className={`inline-flex h-8 items-center gap-1.5 rounded-lg px-3 text-xs font-medium transition ${
                showPackageForm
                  ? 'border border-mk-rule bg-white text-mk-muted hover:text-mk-ink dark:border-mk-dark-rule dark:bg-mk-dark-elevated dark:text-mk-dark-muted'
                  : 'bg-mk-ink text-white hover:bg-mk-ink/90 dark:bg-mk-ivory dark:text-mk-ink dark:hover:bg-white'
              }`}
            >
              {showPackageForm ? (
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <Plus className="h-3.5 w-3.5 text-mk-gold" aria-hidden="true" />
              )}
              <span>{showPackageForm ? 'Fechar' : 'Novo pacote'}</span>
            </button>
          </div>
        )}
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        <div className="rounded-lg border border-mk-rule bg-mk-paper p-3 dark:border-mk-dark-rule dark:bg-mk-dark-elevated">
          <p className="text-[11px] font-medium text-mk-muted dark:text-mk-dark-muted">
            Saldo disponível
          </p>
          <p className="mt-0.5 font-mono text-lg font-medium text-mk-ink dark:text-mk-ivory">
            {totalAvailable}
          </p>
        </div>
        <div className="rounded-lg border border-mk-rule bg-mk-paper p-3 dark:border-mk-dark-rule dark:bg-mk-dark-elevated">
          <p className="text-[11px] font-medium text-mk-muted dark:text-mk-dark-muted">
            Pacotes
          </p>
          <p className="mt-0.5 font-mono text-lg font-medium text-mk-emerald dark:text-emerald-300">
            {packageCredits}
          </p>
        </div>
        <div className="rounded-lg border border-mk-rule bg-mk-paper p-3 dark:border-mk-dark-rule dark:bg-mk-dark-elevated">
          <p className="text-[11px] font-medium text-mk-muted dark:text-mk-dark-muted">
            Reposição
          </p>
          <p className="mt-0.5 font-mono text-lg font-medium text-mk-gold-text dark:text-mk-gold">
            {makeupCredits}
          </p>
        </div>
        <div className="rounded-lg border border-mk-rule bg-mk-paper p-3 dark:border-mk-dark-rule dark:bg-mk-dark-elevated">
          <p className="text-[11px] font-medium text-mk-muted dark:text-mk-dark-muted">
            Janela p/ reposição
          </p>
          <p className="mt-0.5 font-mono text-lg font-medium text-mk-ink dark:text-mk-ivory">
            {noticeHours}h
          </p>
        </div>
      </div>

      {formError && (
        <div
          role="alert"
          className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-200"
        >
          {formError}
        </div>
      )}

      {!readOnly && showPackageForm && (
        <form
          onSubmit={handleSubmitPackage}
          className="space-y-3 rounded-lg border border-mk-rule bg-mk-surface/50 p-4 dark:border-mk-dark-rule dark:bg-mk-dark-elevated/60"
        >
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
            <div className="sm:col-span-2">
              <label htmlFor="pkg-name" className={LABEL_CLASS}>
                Nome do pacote
              </label>
              <input
                id="pkg-name"
                type="text"
                required
                maxLength={120}
                placeholder="Ex.: Pacote 10 aulas"
                value={pkgName}
                onChange={(e) => setPkgName(e.target.value)}
                className={INPUT_CLASS}
              />
            </div>

            <div>
              <label htmlFor="pkg-credits" className={LABEL_CLASS}>
                Qtd. de aulas
              </label>
              <input
                id="pkg-credits"
                type="number"
                required
                min={1}
                max={500}
                value={pkgCredits}
                onChange={(e) => setPkgCredits(e.target.value)}
                className={INPUT_CLASS}
              />
            </div>

            <div>
              <label htmlFor="pkg-price" className={LABEL_CLASS}>
                Valor (R$, opcional)
              </label>
              <input
                id="pkg-price"
                type="text"
                inputMode="decimal"
                placeholder="1200,00"
                value={pkgPriceInput}
                onChange={(e) => setPkgPriceInput(e.target.value)}
                className={INPUT_CLASS}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="pkg-expires" className={LABEL_CLASS}>
                Validade (opcional)
              </label>
              <input
                id="pkg-expires"
                type="date"
                value={pkgExpiresAt}
                onChange={(e) => setPkgExpiresAt(e.target.value)}
                className={INPUT_CLASS}
              />
            </div>

            <div>
              <label htmlFor="pkg-notes" className={LABEL_CLASS}>
                Observações (opcional)
              </label>
              <input
                id="pkg-notes"
                type="text"
                maxLength={500}
                placeholder="Ex.: Pago via Pix em 24/12"
                value={pkgNotes}
                onChange={(e) => setPkgNotes(e.target.value)}
                className={INPUT_CLASS}
              />
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-mk-ink px-4 text-xs font-medium text-white transition hover:bg-mk-ink/90 disabled:opacity-50 dark:bg-mk-ivory dark:text-mk-ink"
            >
              <Check className="h-3.5 w-3.5 text-mk-gold" aria-hidden="true" />
              <span>{submitting ? 'Salvando...' : 'Criar pacote'}</span>
            </button>
          </div>
        </form>
      )}

      {!readOnly && showAdjustForm && (
        <form
          onSubmit={handleSubmitAdjust}
          className="space-y-3 rounded-lg border border-mk-rule bg-mk-surface/50 p-4 dark:border-mk-dark-rule dark:bg-mk-dark-elevated/60"
        >
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
            <div>
              <label htmlFor="adjust-direction" className={LABEL_CLASS}>
                Operação
              </label>
              <select
                id="adjust-direction"
                value={adjustDirection}
                onChange={(e) => setAdjustDirection(e.target.value as 'credit' | 'debit')}
                className={INPUT_CLASS}
              >
                <option value="credit">Adicionar (+)</option>
                <option value="debit">Debitar (-)</option>
              </select>
            </div>
            <div>
              <label htmlFor="adjust-amount" className={LABEL_CLASS}>
                Quantidade
              </label>
              <input
                id="adjust-amount"
                type="number"
                required
                min={1}
                max={100}
                value={adjustAmount}
                onChange={(e) => setAdjustAmount(e.target.value)}
                className={INPUT_CLASS}
              />
            </div>
            <div className="sm:col-span-2">
              <label htmlFor="adjust-reason" className={LABEL_CLASS}>
                Motivo
              </label>
              <input
                id="adjust-reason"
                type="text"
                required
                maxLength={300}
                placeholder="Ex.: Cortesia por feriado / reposição excepcional"
                value={adjustReason}
                onChange={(e) => setAdjustReason(e.target.value)}
                className={INPUT_CLASS}
              />
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={submitting || !adjustReason.trim()}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-mk-ink px-4 text-xs font-medium text-white transition hover:bg-mk-ink/90 disabled:opacity-50 dark:bg-mk-ivory dark:text-mk-ink"
            >
              <Check className="h-3.5 w-3.5 text-mk-gold" aria-hidden="true" />
              <span>{submitting ? 'Aplicando...' : 'Aplicar ajuste'}</span>
            </button>
          </div>
        </form>
      )}

      {/* Pacotes contratados */}
      <div className="space-y-2">
        <h4 className="flex items-center gap-1.5 text-xs font-medium text-mk-muted dark:text-mk-dark-muted">
          <Package className="h-3.5 w-3.5 text-mk-gold" aria-hidden="true" />
          Pacotes contratados ({packages.length})
        </h4>

        {packages.length === 0 ? (
          <p className="rounded-lg bg-mk-surface/50 p-3 text-center text-xs text-mk-muted dark:bg-mk-dark-elevated/60 dark:text-mk-dark-muted">
            Nenhum pacote de aulas cadastrado. Alunos mensalistas acumulam reposição ao cancelar com{' '}
            {noticeHours}h+ de antecedência.
          </p>
        ) : (
          <ul className="divide-y divide-mk-rule rounded-lg border border-mk-rule dark:divide-mk-dark-rule dark:border-mk-dark-rule">
            {packages.map((pkg) => {
              const pct =
                pkg.totalCredits > 0
                  ? Math.round((pkg.remainingCredits / pkg.totalCredits) * 100)
                  : 0
              return (
                <li key={pkg.id} className="space-y-2 px-4 py-3 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-medium text-mk-ink dark:text-mk-ivory">{pkg.name}</span>
                      <span
                        className={`rounded-full border px-2 py-0.5 text-[10px] font-medium ${PACKAGE_STATUS_BADGE[pkg.status]}`}
                      >
                        {PACKAGE_STATUS_LABELS[pkg.status]}
                      </span>
                      {pkg.priceCents && (
                        <span className="font-mono text-mk-muted dark:text-mk-dark-muted">
                          {formatCurrencyBRL(pkg.priceCents)}
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-2">
                      <span className="font-mono font-medium text-mk-ink dark:text-mk-ivory">
                        {pkg.remainingCredits}/{pkg.totalCredits} aulas
                      </span>
                      {!readOnly && pkg.status === 'ACTIVE' && (
                        <button
                          type="button"
                          disabled={cancelingId === pkg.id}
                          onClick={() => void handleCancel(pkg)}
                          aria-label={`Cancelar pacote ${pkg.name}`}
                          className="inline-flex h-7 items-center gap-1 rounded-lg border border-mk-rule bg-white px-2 text-[11px] font-medium text-mk-muted transition hover:text-mk-crimson disabled:opacity-40 dark:border-mk-dark-rule dark:bg-mk-dark-elevated dark:text-mk-dark-muted"
                        >
                          <Ban className="h-3 w-3" aria-hidden="true" />
                          <span>Cancelar pacote</span>
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="h-[3px] w-full overflow-hidden rounded-full bg-mk-surface dark:bg-mk-dark-rule">
                    <div
                      className="h-full rounded-full bg-mk-emerald transition-all"
                      style={{ width: `${Math.min(100, pct)}%` }}
                    />
                  </div>

                  <p className="text-[11px] text-mk-muted dark:text-mk-dark-muted">
                    {pkg.expiresAt
                      ? `Válido até ${formatDateBR(pkg.expiresAt)}`
                      : 'Sem data de expiração'}
                    {pkg.notes ? ` · ${pkg.notes}` : ''}
                  </p>
                </li>
              )
            })}
          </ul>
        )}
      </div>

      {/* Extrato de movimentações */}
      {transactions.length > 0 && (
        <div className="space-y-2 pt-1">
          <h4 className="text-xs font-medium text-mk-muted dark:text-mk-dark-muted">
            Extrato de movimentações
          </h4>
          <ul className="divide-y divide-mk-rule rounded-lg border border-mk-rule dark:divide-mk-dark-rule dark:border-mk-dark-rule">
            {transactions.map((tx) => (
              <li
                key={tx.id}
                className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 text-xs"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-medium text-mk-ink dark:text-mk-ivory">
                      {CREDIT_TX_TYPE_LABELS[tx.transactionType]}
                    </span>
                    <span className="font-mono text-[10px] text-mk-muted dark:text-mk-dark-muted">
                      {formatDateTimeBR(tx.createdAt)}
                    </span>
                  </div>
                  {tx.reason && (
                    <p className="mt-0.5 text-[11px] text-mk-muted dark:text-mk-dark-muted">
                      {tx.reason}
                    </p>
                  )}
                </div>

                <div className="flex items-center gap-3">
                  <span
                    className={`font-mono font-medium ${
                      tx.delta > 0
                        ? 'text-mk-emerald dark:text-emerald-300'
                        : 'text-mk-crimson dark:text-rose-300'
                    }`}
                  >
                    {tx.delta > 0 ? `+${tx.delta}` : tx.delta}
                  </span>
                  <span className="font-mono text-[11px] text-mk-muted dark:text-mk-dark-muted">
                    saldo {tx.balanceAfter}
                  </span>
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  )
}
