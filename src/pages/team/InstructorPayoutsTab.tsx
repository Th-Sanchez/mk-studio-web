import { useEffect, useState, type FormEvent } from 'react'
import {
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  FileDown,
  FileSpreadsheet,
  Loader2,
  Lock,
  RotateCcw,
  SlidersHorizontal,
} from 'lucide-react'
import { ApiError } from '../../services/api'
import { formatCurrencyBRL, parseCurrencyToCents } from '../../services/billingService'
import {
  PAYOUT_CLOSING_STATUS_LABELS,
  closeInstructorPayout,
  exportInstructorPayoutCsv,
  exportInstructorPayoutPdf,
  fetchMonthlyPayouts,
  markPayoutClosingPaid,
  reopenPayoutClosing,
  updateInstructorPayoutRule,
  type InstructorPayoutSummary,
  type MonthlyPayoutOverview,
  type PayoutModel,
} from '../../services/payoutService'
import { formatDateBR, formatDateTimeBR } from '../../utils/formatters'

interface InstructorPayoutsTabProps {
  onRuleUpdated?: () => void
}

function getCurrentMonthIso(): string {
  const now = new Date()
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`
}

function describeRule(item: InstructorPayoutSummary): string {
  if (item.payoutModel === 'FIXED_PER_SESSION' && item.payoutFixedCents) {
    return `${formatCurrencyBRL(item.payoutFixedCents)} / sessão`
  }
  if (item.payoutModel === 'PERCENTAGE' && item.payoutPercentage != null) {
    return `${Number(item.payoutPercentage).toFixed(1).replace('.', ',')}% comissão`
  }
  return 'Sem repasse'
}

function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  URL.revokeObjectURL(url)
}

export function InstructorPayoutsTab({ onRuleUpdated }: InstructorPayoutsTabProps) {
  const [month, setMonth] = useState(getCurrentMonthIso)
  const [reloadToken, setReloadToken] = useState(0)
  const [overview, setOverview] = useState<MonthlyPayoutOverview | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [feedback, setFeedback] = useState<string | null>(null)

  const [expandedInstructorId, setExpandedInstructorId] = useState<string | null>(null)
  const [editingRuleId, setEditingRuleId] = useState<string | null>(null)
  const [ruleModel, setRuleModel] = useState<PayoutModel>('FIXED_PER_SESSION')
  const [ruleFixedInput, setRuleFixedInput] = useState('')
  const [rulePctInput, setRulePctInput] = useState('')
  const [busyId, setBusyId] = useState<string | null>(null)

  useEffect(() => {
    let active = true
    Promise.resolve()
      .then(() => {
        if (!active) return null
        setLoading(true)
        setError(null)
        return fetchMonthlyPayouts(month)
      })
      .then((data) => {
        if (!active || !data) return
        setOverview(data)
      })
      .catch((err) => {
        if (!active) return
        setError(
          err instanceof ApiError ? err.message : 'Não foi possível carregar os repasses do mês.',
        )
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [month, reloadToken])

  function openRuleEditor(item: InstructorPayoutSummary) {
    if (editingRuleId === item.instructorId) {
      setEditingRuleId(null)
      return
    }
    setEditingRuleId(item.instructorId)
    setRuleModel(item.payoutModel === 'NONE' ? 'FIXED_PER_SESSION' : item.payoutModel)
    setRuleFixedInput(
      item.payoutFixedCents ? (item.payoutFixedCents / 100).toFixed(2).replace('.', ',') : '',
    )
    setRulePctInput(
      item.payoutPercentage != null ? String(item.payoutPercentage).replace('.', ',') : '',
    )
    setError(null)
  }

  async function handleSaveRule(e: FormEvent, instructorId: string) {
    e.preventDefault()
    setError(null)
    let payoutFixedCents: number | null = null
    let payoutPercentage: number | null = null

    if (ruleModel === 'FIXED_PER_SESSION') {
      payoutFixedCents = parseCurrencyToCents(ruleFixedInput)
      if (!payoutFixedCents) {
        setError('Informe um valor fixo válido por sessão (ex.: 60,00).')
        return
      }
    } else if (ruleModel === 'PERCENTAGE') {
      const normalized = Number(rulePctInput.replace(',', '.'))
      if (!Number.isFinite(normalized) || normalized <= 0 || normalized > 100) {
        setError('Informe um percentual válido entre 0,01 e 100.')
        return
      }
      payoutPercentage = normalized
    }

    setBusyId(instructorId)
    try {
      await updateInstructorPayoutRule(instructorId, {
        payoutModel: ruleModel,
        payoutFixedCents,
        payoutPercentage,
      })
      setEditingRuleId(null)
      setFeedback('Regra de remuneração atualizada.')
      setReloadToken((t) => t + 1)
      onRuleUpdated?.()
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Erro ao atualizar regra de repasse.')
    } finally {
      setBusyId(null)
    }
  }

  async function handleCloseMonth(item: InstructorPayoutSummary) {
    setBusyId(item.instructorId)
    setError(null)
    try {
      await closeInstructorPayout({
        instructorId: item.instructorId,
        referenceMonth: month,
      })
      setFeedback(`Fechamento de ${item.instructorName} concluído para ${month}.`)
      setReloadToken((t) => t + 1)
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Erro ao fechar repasse mensal.')
    } finally {
      setBusyId(null)
    }
  }

  async function handleMarkPaid(closingId: string, instructorName: string) {
    setBusyId(closingId)
    setError(null)
    try {
      await markPayoutClosingPaid(closingId)
      setFeedback(`Repasse de ${instructorName} marcado como pago.`)
      setReloadToken((t) => t + 1)
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Erro ao marcar repasse como pago.')
    } finally {
      setBusyId(null)
    }
  }

  async function handleReopen(closingId: string, instructorName: string) {
    setBusyId(closingId)
    setError(null)
    try {
      await reopenPayoutClosing(closingId)
      setFeedback(`Fechamento de ${instructorName} reaberto.`)
      setReloadToken((t) => t + 1)
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Erro ao reabrir fechamento.')
    } finally {
      setBusyId(null)
    }
  }

  async function handleExport(instructorId: string, format: 'csv' | 'pdf') {
    setBusyId(`${instructorId}-${format}`)
    setError(null)
    try {
      const result =
        format === 'csv'
          ? await exportInstructorPayoutCsv(instructorId, month)
          : await exportInstructorPayoutPdf(instructorId, month)
      downloadBlob(result.blob, result.filename || `repasse-${month}.${format}`)
      setFeedback(`Demonstrativo ${format.toUpperCase()} exportado.`)
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : `Erro ao exportar demonstrativo em ${format.toUpperCase()}.`,
      )
    } finally {
      setBusyId(null)
    }
  }

  return (
    <section
      id="panel-repasses"
      role="tabpanel"
      aria-label="Repasses e fechamento mensal"
      className="space-y-4"
    >
      <div className="flex flex-col gap-3 rounded-xl border border-mk-rule bg-white p-4 sm:flex-row sm:items-center sm:justify-between dark:border-mk-dark-rule dark:bg-mk-dark-surface">
        <div>
          <h3 className="font-display text-base font-medium text-mk-ink dark:text-mk-ivory">
            Fechamento mensal de repasses
          </h3>
          <p className="text-xs text-mk-muted dark:text-mk-dark-muted">
            Considera apenas sessões concluídas (COMPLETED). Canceladas e faltas são ignoradas.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <label
            htmlFor="payout-month"
            className="text-xs font-medium text-mk-muted dark:text-mk-dark-muted"
          >
            Mês
          </label>
          <input
            id="payout-month"
            type="month"
            value={month}
            onChange={(e) => setMonth(e.target.value)}
            className="h-9 rounded-lg border border-mk-input bg-white px-2.5 font-mono text-xs text-mk-ink dark:border-mk-dark-rule dark:bg-mk-dark-elevated dark:text-mk-ivory"
          />
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-800 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-200"
        >
          {error}
        </div>
      )}

      {feedback && (
        <div
          role="status"
          className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs text-emerald-900 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-200"
        >
          {feedback}
        </div>
      )}

      {overview && (
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <div className="rounded-xl border border-mk-rule bg-white p-4 dark:border-mk-dark-rule dark:bg-mk-dark-surface">
            <p className="text-[11px] text-mk-muted dark:text-mk-dark-muted">Total a pagar</p>
            <p className="mt-1 font-mono text-xl font-medium tabular-nums text-mk-ink dark:text-mk-ivory">
              {formatCurrencyBRL(overview.totalPayoutCents)}
            </p>
          </div>
          <div className="rounded-xl border border-mk-rule bg-white p-4 dark:border-mk-dark-rule dark:bg-mk-dark-surface">
            <p className="text-[11px] text-mk-muted dark:text-mk-dark-muted">Sessões elegíveis</p>
            <p className="mt-1 font-mono text-xl font-medium tabular-nums text-mk-emerald dark:text-emerald-300">
              {overview.totalCompletedSessions}
            </p>
          </div>
          <div className="rounded-xl border border-mk-rule bg-white p-4 dark:border-mk-dark-rule dark:bg-mk-dark-surface">
            <p className="text-[11px] text-mk-muted dark:text-mk-dark-muted">Fechados</p>
            <p className="mt-1 font-mono text-xl font-medium tabular-nums text-mk-ink dark:text-mk-ivory">
              {overview.closedCount}
            </p>
          </div>
          <div className="rounded-xl border border-mk-rule bg-white p-4 dark:border-mk-dark-rule dark:bg-mk-dark-surface">
            <p className="text-[11px] text-mk-muted dark:text-mk-dark-muted">Pagos</p>
            <p className="mt-1 font-mono text-xl font-medium tabular-nums text-mk-gold-text dark:text-mk-gold">
              {overview.paidCount}
            </p>
          </div>
        </div>
      )}

      {loading ? (
        <div className="flex items-center justify-center rounded-xl border border-mk-rule bg-white py-12 text-xs text-mk-muted dark:border-mk-dark-rule dark:bg-mk-dark-surface">
          <Loader2 className="mr-2 h-4 w-4 animate-spin text-mk-gold" aria-hidden="true" />
          Calculando repasses...
        </div>
      ) : !overview || overview.instructors.length === 0 ? (
        <p className="rounded-xl border border-mk-rule bg-white p-6 text-center text-xs text-mk-muted dark:border-mk-dark-rule dark:bg-mk-dark-surface">
          Nenhum profissional encontrado para o mês selecionado.
        </p>
      ) : (
        <div className="space-y-3">
          {overview.instructors.map((item) => {
            const expanded = expandedInstructorId === item.instructorId
            const editingRule = editingRuleId === item.instructorId
            const closing = item.closing
            return (
              <article
                key={item.instructorId}
                className="rounded-xl border border-mk-rule bg-white p-5 dark:border-mk-dark-rule dark:bg-mk-dark-surface"
              >
                <div className="flex flex-col justify-between gap-3 lg:flex-row lg:items-center">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-display text-sm font-medium text-mk-ink dark:text-mk-ivory">
                        {item.instructorName}
                      </span>
                      <span className="rounded-full border border-mk-rule bg-mk-paper px-2 py-0.5 text-[10px] font-medium text-mk-muted dark:border-mk-dark-rule dark:bg-mk-dark-elevated dark:text-mk-dark-muted">
                        {describeRule(item)}
                      </span>
                      {closing && (
                        <span
                          className={`rounded-full border px-2 py-0.5 text-[10px] font-medium ${
                            closing.status === 'PAID'
                              ? 'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-200'
                              : 'border-amber-200 bg-amber-50 text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-200'
                          }`}
                        >
                          {PAYOUT_CLOSING_STATUS_LABELS[closing.status]}
                        </span>
                      )}
                    </div>
                    <p className="font-mono text-xs tabular-nums text-mk-muted dark:text-mk-dark-muted">
                      {item.completedSessionsCount} concluídas · {item.ignoredSessionsCount}{' '}
                      ignoradas
                      {item.payoutModel === 'PERCENTAGE' &&
                        ` · Base ${formatCurrencyBRL(item.baseRevenueCents)}`}
                    </p>
                    {closing && (
                      <p className="text-[11px] text-mk-muted dark:text-mk-dark-muted">
                        Fechado por {closing.closedByName || closing.closedByEmail || 'Admin'} em{' '}
                        {formatDateTimeBR(closing.closedAt)}
                        {closing.paidAt &&
                          ` · Pago por ${closing.paidByName || 'Admin'} em ${formatDateTimeBR(closing.paidAt)}`}
                      </p>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <span className="mr-1 font-mono text-lg font-medium tabular-nums text-mk-ink dark:text-mk-ivory">
                      {formatCurrencyBRL(closing ? closing.totalPayoutCents : item.totalPayoutCents)}
                    </span>

                    <button
                      type="button"
                      onClick={() => openRuleEditor(item)}
                      aria-label={`Configurar regra de ${item.instructorName}`}
                      className="inline-flex h-8 items-center gap-1 rounded-lg border border-mk-rule bg-white px-2.5 text-xs font-medium text-mk-ink hover:bg-mk-surface dark:border-mk-dark-rule dark:bg-mk-dark-elevated dark:text-mk-ivory"
                    >
                      <SlidersHorizontal className="h-3.5 w-3.5 text-mk-gold" aria-hidden="true" />
                      Regra
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        setExpandedInstructorId(expanded ? null : item.instructorId)
                      }
                      aria-expanded={expanded}
                      className="inline-flex h-8 items-center gap-1 rounded-lg border border-mk-rule bg-white px-2.5 text-xs font-medium text-mk-ink hover:bg-mk-surface dark:border-mk-dark-rule dark:bg-mk-dark-elevated dark:text-mk-ivory"
                    >
                      {expanded ? (
                        <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
                      ) : (
                        <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
                      )}
                      Sessões
                    </button>

                    <button
                      type="button"
                      disabled={busyId !== null}
                      onClick={() => void handleExport(item.instructorId, 'csv')}
                      aria-label={`Exportar CSV de ${item.instructorName}`}
                      className="inline-flex h-8 items-center gap-1 rounded-lg border border-mk-rule bg-white px-2 text-xs font-medium text-mk-ink hover:bg-mk-surface disabled:opacity-50 dark:border-mk-dark-rule dark:bg-mk-dark-elevated dark:text-mk-ivory"
                    >
                      <FileSpreadsheet className="h-3.5 w-3.5 text-mk-muted" aria-hidden="true" />
                      CSV
                    </button>

                    <button
                      type="button"
                      disabled={busyId !== null}
                      onClick={() => void handleExport(item.instructorId, 'pdf')}
                      aria-label={`Exportar PDF de ${item.instructorName}`}
                      className="inline-flex h-8 items-center gap-1 rounded-lg border border-mk-rule bg-white px-2 text-xs font-medium text-mk-ink hover:bg-mk-surface disabled:opacity-50 dark:border-mk-dark-rule dark:bg-mk-dark-elevated dark:text-mk-ivory"
                    >
                      <FileDown className="h-3.5 w-3.5 text-mk-muted" aria-hidden="true" />
                      PDF
                    </button>

                    {!closing ? (
                      <button
                        type="button"
                        disabled={busyId !== null}
                        onClick={() => void handleCloseMonth(item)}
                        aria-label={`Fechar mês de ${item.instructorName}`}
                        className="inline-flex h-8 items-center gap-1 rounded-lg bg-mk-ink px-3 text-xs font-medium text-white hover:bg-mk-ink/90 disabled:opacity-50 dark:bg-mk-ivory dark:text-mk-ink"
                      >
                        <Lock className="h-3 w-3 text-mk-gold" aria-hidden="true" />
                        Fechar mês
                      </button>
                    ) : closing.status === 'CLOSED' ? (
                      <>
                        <button
                          type="button"
                          disabled={busyId !== null}
                          onClick={() => void handleMarkPaid(closing.id, item.instructorName)}
                          aria-label={`Marcar pago ${item.instructorName}`}
                          className="inline-flex h-8 items-center gap-1 rounded-lg bg-mk-emerald px-3 text-xs font-medium text-white hover:opacity-90 disabled:opacity-50"
                        >
                          <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                          Marcar pago
                        </button>
                        <button
                          type="button"
                          disabled={busyId !== null}
                          onClick={() => void handleReopen(closing.id, item.instructorName)}
                          aria-label={`Reabrir ${item.instructorName}`}
                          className="inline-flex h-8 items-center gap-1 rounded-lg border border-mk-rule bg-white px-2.5 text-xs font-medium text-mk-muted hover:text-mk-ink disabled:opacity-50 dark:border-mk-dark-rule dark:bg-mk-dark-elevated"
                        >
                          <RotateCcw className="h-3 w-3" aria-hidden="true" />
                          Reabrir
                        </button>
                      </>
                    ) : null}
                  </div>
                </div>

                {editingRule && (
                  <form
                    onSubmit={(e) => void handleSaveRule(e, item.instructorId)}
                    className="mt-4 grid gap-3 rounded-lg border border-mk-rule bg-mk-paper p-3.5 sm:grid-cols-4 sm:items-end dark:border-mk-dark-rule dark:bg-mk-dark-elevated/60"
                  >
                    <div>
                      <label
                        htmlFor={`rule-model-${item.instructorId}`}
                        className="mb-1 block text-[11px] font-medium text-mk-muted dark:text-mk-dark-muted"
                      >
                        Modelo
                      </label>
                      <select
                        id={`rule-model-${item.instructorId}`}
                        value={ruleModel}
                        onChange={(e) => setRuleModel(e.target.value as PayoutModel)}
                        className="h-9 w-full rounded-lg border border-mk-input bg-white px-2.5 text-xs dark:border-mk-dark-rule dark:bg-mk-dark-surface dark:text-mk-ivory"
                      >
                        <option value="FIXED_PER_SESSION">Valor fixo por sessão</option>
                        <option value="PERCENTAGE">Percentual de comissão</option>
                        <option value="NONE">Sem repasse</option>
                      </select>
                    </div>

                    {ruleModel === 'FIXED_PER_SESSION' && (
                      <div>
                        <label
                          htmlFor={`rule-fixed-${item.instructorId}`}
                          className="mb-1 block text-[11px] font-medium text-mk-muted dark:text-mk-dark-muted"
                        >
                          Valor por sessão (R$)
                        </label>
                        <input
                          id={`rule-fixed-${item.instructorId}`}
                          type="text"
                          required
                          inputMode="decimal"
                          placeholder="60,00"
                          value={ruleFixedInput}
                          onChange={(e) => setRuleFixedInput(e.target.value)}
                          className="h-9 w-full rounded-lg border border-mk-input bg-white px-2.5 font-mono text-xs dark:border-mk-dark-rule dark:bg-mk-dark-surface dark:text-mk-ivory"
                        />
                      </div>
                    )}

                    {ruleModel === 'PERCENTAGE' && (
                      <div>
                        <label
                          htmlFor={`rule-pct-${item.instructorId}`}
                          className="mb-1 block text-[11px] font-medium text-mk-muted dark:text-mk-dark-muted"
                        >
                          Percentual (%)
                        </label>
                        <input
                          id={`rule-pct-${item.instructorId}`}
                          type="text"
                          required
                          inputMode="decimal"
                          placeholder="40,0"
                          value={rulePctInput}
                          onChange={(e) => setRulePctInput(e.target.value)}
                          className="h-9 w-full rounded-lg border border-mk-input bg-white px-2.5 font-mono text-xs dark:border-mk-dark-rule dark:bg-mk-dark-surface dark:text-mk-ivory"
                        />
                      </div>
                    )}

                    <div className="flex items-center gap-2">
                      <button
                        type="submit"
                        disabled={busyId === item.instructorId}
                        className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-mk-ink px-3.5 text-xs font-medium text-white hover:bg-mk-ink/90 disabled:opacity-50 dark:bg-mk-ivory dark:text-mk-ink"
                      >
                        <Check className="h-3.5 w-3.5 text-mk-gold" aria-hidden="true" />
                        Salvar regra
                      </button>
                    </div>
                  </form>
                )}

                {expanded && (
                  <div className="mt-4 overflow-x-auto border-t border-mk-rule pt-3 dark:border-mk-dark-rule">
                    {item.sessions.length === 0 ? (
                      <p className="text-xs text-mk-muted dark:text-mk-dark-muted">
                        Nenhuma sessão concluída elegível neste mês.
                      </p>
                    ) : (
                      <table className="w-full min-w-[520px] text-xs">
                        <thead className="text-[11px] text-mk-muted dark:text-mk-dark-muted">
                          <tr>
                            <th className="py-1.5 text-left font-medium">Data</th>
                            <th className="py-1.5 text-left font-medium">Horário</th>
                            <th className="py-1.5 text-left font-medium">Aluno</th>
                            <th className="py-1.5 text-right font-medium">Base atrib.</th>
                            <th className="py-1.5 text-right font-medium">Repasse</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-mk-rule font-mono tabular-nums dark:divide-mk-dark-rule">
                          {item.sessions.map((s) => (
                            <tr key={s.sessionId}>
                              <td className="py-2">{formatDateBR(s.sessionDate)}</td>
                              <td className="py-2">
                                {s.startTime.slice(0, 5)}–{s.endTime.slice(0, 5)}
                              </td>
                              <td className="py-2 font-sans">{s.studentFullName}</td>
                              <td className="py-2 text-right text-mk-muted dark:text-mk-dark-muted">
                                {formatCurrencyBRL(s.attributedRevenueCents)}
                              </td>
                              <td className="py-2 text-right font-medium text-mk-emerald dark:text-emerald-300">
                                {formatCurrencyBRL(s.payoutCents)}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    )}
                  </div>
                )}
              </article>
            )
          })}
        </div>
      )}
    </section>
  )
}
