import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  AlertTriangle,
  ArrowUpRight,
  BellRing,
  Loader2,
  MessageCircle,
  Play,
  RefreshCw,
} from 'lucide-react'
import { ApiError } from '../../services/api'
import {
  REMINDER_CHANNEL_LABELS,
  REMINDER_STATUS_LABELS,
  REMINDER_TYPE_LABELS,
  fetchChurnRiskStudents,
  fetchReminderDispatches,
  runReminders,
  type ChurnRiskStudent,
  type ReminderDispatchItem,
  type ReminderDispatchStatus,
  type ReminderRunSummary,
  type ReminderType,
} from '../../services/reminderService'
import type { PagedResponse } from '../../types/anamnesis'
import { buildWhatsAppUrl, formatDateBR, formatDateTimeBR } from '../../utils/formatters'

const SELECT_CLASS =
  'h-9 w-full rounded-lg border border-mk-input bg-white px-3 text-sm text-mk-ink focus:border-mk-ink focus:outline-none dark:border-mk-dark-rule dark:bg-mk-dark-elevated dark:text-mk-ivory dark:focus:border-mk-gold'

function getStatusBadgeClass(status: ReminderDispatchStatus): string {
  if (status === 'SENT') {
    return 'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-200'
  }
  if (status === 'SKIPPED_OPT_OUT') {
    return 'border-amber-200 bg-amber-50 text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-200'
  }
  return 'border-rose-200 bg-rose-50 text-rose-800 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-200'
}

export function RemindersTab() {
  const [typeFilter, setTypeFilter] = useState<ReminderType | ''>('')
  const [statusFilter, setStatusFilter] = useState<ReminderDispatchStatus | ''>('')
  const [reloadToken, setReloadToken] = useState(0)

  const [dispatchesPage, setDispatchesPage] = useState<PagedResponse<ReminderDispatchItem> | null>(
    null,
  )
  const [churnRisk, setChurnRisk] = useState<ChurnRiskStudent[]>([])
  const [loading, setLoading] = useState(true)
  const [running, setRunning] = useState<'dry' | 'live' | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [lastRun, setLastRun] = useState<ReminderRunSummary | null>(null)

  useEffect(() => {
    let active = true
    Promise.resolve()
      .then(() => {
        if (!active) return
        setLoading(true)
        setError(null)
        return Promise.all([
          fetchReminderDispatches({
            type: typeFilter || undefined,
            status: statusFilter || undefined,
            page: 0,
            size: 20,
          }),
          fetchChurnRiskStudents(),
        ])
      })
      .then((res) => {
        if (!active || !res) return
        const [pageData, riskData] = res
        setDispatchesPage(pageData)
        setChurnRisk(riskData)
      })
      .catch((err) => {
        if (!active) return
        setError(
          err instanceof ApiError
            ? err.message
            : 'Não foi possível carregar os lembretes e a fila de evasão.',
        )
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [typeFilter, statusFilter, reloadToken])

  async function handleRun(dryRun: boolean) {
    setRunning(dryRun ? 'dry' : 'live')
    setError(null)
    try {
      const summary = await runReminders(dryRun)
      setLastRun(summary)
      if (!dryRun) {
        setReloadToken((t) => t + 1)
      }
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : 'Falha ao executar disparos de lembretes.',
      )
    } finally {
      setRunning(null)
    }
  }

  return (
    <section
      id="panel-lembretes"
      role="tabpanel"
      aria-label="Lembretes automáticos e risco de evasão"
      className="space-y-4"
    >
      <div className="flex flex-col gap-3 rounded-xl border border-mk-rule bg-white p-5 sm:flex-row sm:items-center sm:justify-between dark:border-mk-dark-rule dark:bg-mk-dark-surface">
        <div>
          <h2 className="flex items-center gap-2 font-display text-base font-medium text-mk-ink dark:text-mk-ivory">
            <BellRing className="h-4 w-4 text-mk-gold" aria-hidden="true" />
            Automação de lembretes
          </h2>
          <p className="mt-0.5 text-xs text-mk-muted dark:text-mk-dark-muted">
            Sessões (D-1), vencimentos Pix (D-2), atrasos Pix (D+3) e risco de evasão — com
            idempotência e respeito ao opt-out LGPD.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={running !== null}
            onClick={() => void handleRun(true)}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-mk-input bg-white px-3 text-xs font-medium text-mk-ink transition hover:bg-mk-surface disabled:opacity-50 dark:border-mk-dark-rule dark:bg-mk-dark-elevated dark:text-mk-ivory"
          >
            {running === 'dry' ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
            ) : (
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            Simular disparos
          </button>
          <button
            type="button"
            disabled={running !== null}
            onClick={() => void handleRun(false)}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-mk-ink px-3.5 text-xs font-medium text-white transition hover:bg-mk-ink/90 disabled:opacity-50 dark:bg-mk-ivory dark:text-mk-ink"
          >
            {running === 'live' ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
            ) : (
              <Play className="h-3.5 w-3.5 text-mk-gold" aria-hidden="true" />
            )}
            Executar disparos agora
          </button>
        </div>
      </div>

      {lastRun && (
        <div
          role="status"
          className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs text-emerald-900 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-200"
        >
          <strong>{lastRun.dryRun ? 'Simulação concluída:' : 'Disparos executados:'}</strong>{' '}
          {lastRun.sentCount} enviados · {lastRun.skippedOptOutCount} pulados (opt-out LGPD) ·{' '}
          {lastRun.skippedDuplicateCount} já enviados · {lastRun.failedCount} falhas ·{' '}
          {lastRun.churnRiskCount} em risco de evasão.
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-800 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-200"
        >
          {error}
        </div>
      )}

      {/* Fila de risco de evasão */}
      <div className="rounded-xl border border-mk-rule bg-white dark:border-mk-dark-rule dark:bg-mk-dark-surface">
        <div className="flex items-center justify-between border-b border-mk-rule px-5 py-3.5 dark:border-mk-dark-rule">
          <h3 className="flex items-center gap-2 text-sm font-medium text-mk-ink dark:text-mk-ivory">
            <AlertTriangle className="h-4 w-4 text-amber-600 dark:text-mk-gold" aria-hidden="true" />
            Fila de risco de evasão ({churnRisk.length})
          </h3>
        </div>

        {loading ? (
          <p className="px-5 py-6 text-xs text-mk-muted dark:text-mk-dark-muted">Carregando...</p>
        ) : churnRisk.length === 0 ? (
          <p className="px-5 py-6 text-xs text-mk-muted dark:text-mk-dark-muted">
            Nenhum aluno ativo em risco de evasão no período configurado.
          </p>
        ) : (
          <ul className="divide-y divide-mk-rule dark:divide-mk-dark-rule">
            {churnRisk.map((item) => (
              <li
                key={item.studentId}
                className="flex flex-col gap-2 px-5 py-3.5 sm:flex-row sm:items-center sm:justify-between"
              >
                <div>
                  <Link
                    to={`/alunos/${item.studentId}`}
                    className="inline-flex items-center gap-1 text-sm font-medium text-mk-ink hover:text-mk-gold-text dark:text-mk-ivory dark:hover:text-mk-gold"
                  >
                    {item.fullName}
                    <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                  <p className="text-xs text-mk-muted dark:text-mk-dark-muted">
                    {item.lastCompletedSessionDate
                      ? `Última presença: ${formatDateBR(item.lastCompletedSessionDate)}`
                      : 'Sem presenças registradas'}{' '}
                    · {item.hasUpcomingSession ? 'Com aula futura' : 'Sem aula agendada'}
                    {!item.communicationsOptIn ? ' · Opt-out LGPD' : ''}
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <span className="rounded-md border border-amber-200 bg-amber-50 px-2 py-0.5 font-mono text-xs font-medium text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-200">
                    {item.daysWithoutAttendance} dias
                  </span>
                  <a
                    href={buildWhatsAppUrl(
                      item.phone,
                      `Olá ${item.fullName.split(' ')[0]}! Sentimos sua falta no MK STUDIO. Vamos agendar seu próximo treino?`,
                    )}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex h-8 items-center gap-1 rounded-lg border border-mk-rule bg-white px-2.5 text-xs font-medium text-mk-emerald hover:border-mk-emerald/50 dark:border-mk-dark-rule dark:bg-mk-dark-elevated"
                  >
                    <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
                    WhatsApp
                  </a>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* Histórico de disparos */}
      <div className="rounded-xl border border-mk-rule bg-white dark:border-mk-dark-rule dark:bg-mk-dark-surface">
        <div className="grid gap-3 border-b border-mk-rule px-5 py-4 sm:grid-cols-2 dark:border-mk-dark-rule">
          <div>
            <label
              htmlFor="reminder-type-filter"
              className="mb-1 block text-xs font-medium text-mk-muted dark:text-mk-dark-muted"
            >
              Filtrar por tipo
            </label>
            <select
              id="reminder-type-filter"
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value as ReminderType | '')}
              className={SELECT_CLASS}
            >
              <option value="">Todos os tipos</option>
              {Object.entries(REMINDER_TYPE_LABELS).map(([key, label]) => (
                <option key={key} value={key}>
                  {label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label
              htmlFor="reminder-status-filter"
              className="mb-1 block text-xs font-medium text-mk-muted dark:text-mk-dark-muted"
            >
              Filtrar por status
            </label>
            <select
              id="reminder-status-filter"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as ReminderDispatchStatus | '')}
              className={SELECT_CLASS}
            >
              <option value="">Todos os status</option>
              {Object.entries(REMINDER_STATUS_LABELS).map(([key, label]) => (
                <option key={key} value={key}>
                  {label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {loading ? (
          <p className="px-5 py-6 text-xs text-mk-muted dark:text-mk-dark-muted">Carregando...</p>
        ) : !dispatchesPage || dispatchesPage.content.length === 0 ? (
          <p className="px-5 py-6 text-xs text-mk-muted dark:text-mk-dark-muted">
            Nenhum disparo registrado com os filtros atuais.
          </p>
        ) : (
          <ul className="divide-y divide-mk-rule dark:divide-mk-dark-rule">
            {dispatchesPage.content.map((dispatch) => (
              <li key={dispatch.id} className="space-y-1.5 px-5 py-3.5 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-medium text-mk-ink dark:text-mk-ivory">
                      {dispatch.studentFullName}
                    </span>
                    <span className="rounded bg-mk-surface px-2 py-0.5 text-[11px] text-mk-muted dark:bg-mk-dark-elevated dark:text-mk-dark-muted">
                      {REMINDER_TYPE_LABELS[dispatch.reminderType]}
                    </span>
                    <span className="text-mk-muted dark:text-mk-dark-muted">
                      · {REMINDER_CHANNEL_LABELS[dispatch.channel]}
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <span
                      className={`rounded-full border px-2 py-0.5 text-[10px] font-medium ${getStatusBadgeClass(dispatch.status)}`}
                    >
                      {REMINDER_STATUS_LABELS[dispatch.status]}
                    </span>
                    <span className="font-mono text-[11px] text-mk-muted dark:text-mk-dark-muted">
                      {formatDateTimeBR(dispatch.dispatchedAt)}
                    </span>
                  </div>
                </div>
                {dispatch.errorMessage ? (
                  <p className="text-rose-700 dark:text-rose-300">{dispatch.errorMessage}</p>
                ) : (
                  dispatch.messagePreview && (
                    <p className="text-mk-muted dark:text-mk-dark-muted">
                      {dispatch.messagePreview}
                    </p>
                  )
                )}
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  )
}
