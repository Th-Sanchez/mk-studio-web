import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  AlertTriangle,
  ArrowUpRight,
  BellRing,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  FileSearch,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Trash2,
} from 'lucide-react'
import { AppShell } from '../components/AppShell'
import { RemindersTab } from './governance/RemindersTab'
import { ApiError } from '../services/api'
import { clearLocalSession } from '../services/authService'
import {
  AUDIT_ACTIONS,
  AUDIT_ACTION_LABELS,
  executeDataRetention,
  fetchAuditLogs,
  fetchRetentionPreview,
  type AuditAction,
  type AuditLogItem,
  type RetentionExecutionResult,
  type RetentionPreview,
} from '../services/governanceService'
import { fetchStudents } from '../services/studentService'
import type { PagedResponse, StudentListItem } from '../types/anamnesis'
import { formatDateBR, formatDateTimeBR } from '../utils/formatters'

type GovernanceTab = 'audit' | 'retention' | 'reminders'

const PAGE_SIZE = 20

const SELECT_CLASS =
  'h-9 w-full rounded-lg border border-mk-input bg-white px-3 text-sm text-mk-ink focus:border-mk-ink focus:outline-none dark:border-mk-dark-rule dark:bg-mk-dark-elevated dark:text-mk-ivory dark:focus:border-mk-gold'

function getActionBadgeTone(action: AuditAction): string {
  if (action === 'STUDENT_DELETED' || action === 'STUDENT_RETENTION_PURGED') {
    return 'border-rose-200 bg-rose-50 text-rose-800 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-200'
  }
  if (action === 'STUDENT_PDF_EXPORTED' || action === 'STUDENT_DATA_EXPORTED') {
    return 'border-amber-200 bg-amber-50 text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-200'
  }
  if (action === 'PAYMENT_MARKED_PAID') {
    return 'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-200'
  }
  return 'border-mk-rule bg-mk-surface text-mk-ink dark:border-mk-dark-rule dark:bg-mk-dark-elevated dark:text-mk-ivory'
}

function isRemovedStudentAction(action: AuditAction): boolean {
  return action === 'STUDENT_DELETED' || action === 'STUDENT_RETENTION_PURGED'
}

export function GovernancePage() {
  const navigate = useNavigate()
  const [activeTab, setActiveTab] = useState<GovernanceTab>('audit')

  // Audit filters & pagination
  const [studentFilter, setStudentFilter] = useState('')
  const [actionFilter, setActionFilter] = useState<AuditAction | ''>('')
  const [page, setPage] = useState(0)
  const [auditReloadToken, setAuditReloadToken] = useState(0)

  const [students, setStudents] = useState<StudentListItem[]>([])
  const [auditPage, setAuditPage] = useState<PagedResponse<AuditLogItem> | null>(null)
  const [loadedAuditKey, setLoadedAuditKey] = useState('')
  const [auditError, setAuditError] = useState<string | null>(null)

  const auditRequestKey = `${studentFilter}|${actionFilter}|${page}|${auditReloadToken}`
  const loadingAudit = loadedAuditKey !== auditRequestKey

  // Retention state
  const [retentionReloadToken, setRetentionReloadToken] = useState(0)
  const [retentionPreview, setRetentionPreview] = useState<RetentionPreview | null>(null)
  const [loadedRetentionKey, setLoadedRetentionKey] = useState('')
  const [retentionError, setRetentionError] = useState<string | null>(null)

  const retentionRequestKey = String(retentionReloadToken)
  const loadingRetention = loadedRetentionKey !== retentionRequestKey

  // Execution & 2-step confirmation state
  const [runningRetention, setRunningRetention] = useState(false)
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [confirmChecked, setConfirmChecked] = useState(false)
  const [lastExecution, setLastExecution] = useState<RetentionExecutionResult | null>(null)
  const [actionFeedback, setActionFeedback] = useState<string | null>(null)

  // Load students list once for filter options & name lookup
  useEffect(() => {
    let active = true
    fetchStudents({ page: 0, size: 100 })
      .then((res) => {
        if (!active) return
        setStudents(res.content)
      })
      .catch((err) => {
        if (!active) return
        if (err instanceof ApiError && err.status === 401) {
          clearLocalSession()
          navigate('/login', { replace: true })
        }
      })
    return () => {
      active = false
    }
  }, [navigate])

  // Load audit logs whenever filters/page/reload change
  useEffect(() => {
    let active = true
    const key = auditRequestKey

    fetchAuditLogs({
      studentId: studentFilter || undefined,
      action: actionFilter || undefined,
      page,
      size: PAGE_SIZE,
    })
      .then((res) => {
        if (!active) return
        setAuditPage(res)
        setAuditError(null)
      })
      .catch((err) => {
        if (!active) return
        if (err instanceof ApiError && err.status === 401) {
          clearLocalSession()
          navigate('/login', { replace: true })
          return
        }
        setAuditError(
          err instanceof Error
            ? err.message
            : 'Não foi possível carregar os registros de auditoria.',
        )
      })
      .finally(() => {
        if (active) setLoadedAuditKey(key)
      })

    return () => {
      active = false
    }
  }, [auditRequestKey, studentFilter, actionFilter, page, navigate])

  // Load retention preview whenever reload token changes
  useEffect(() => {
    let active = true
    const key = retentionRequestKey

    fetchRetentionPreview()
      .then((res) => {
        if (!active) return
        setRetentionPreview(res)
        setRetentionError(null)
      })
      .catch((err) => {
        if (!active) return
        if (err instanceof ApiError && err.status === 401) {
          clearLocalSession()
          navigate('/login', { replace: true })
          return
        }
        setRetentionError(
          err instanceof Error
            ? err.message
            : 'Não foi possível carregar a prévia de retenção de dados.',
        )
      })
      .finally(() => {
        if (active) setLoadedRetentionKey(key)
      })

    return () => {
      active = false
    }
  }, [retentionRequestKey, navigate])

  const studentNameById = useMemo(() => {
    const map = new Map<string, string>()
    for (const student of students) {
      map.set(student.id, student.fullName)
    }
    return map
  }, [students])

  const eligibleCount = retentionPreview?.eligibleCount ?? 0
  const hasActiveFilters = Boolean(studentFilter || actionFilter)
  const totalPages = Math.max(1, auditPage?.totalPages ?? 1)
  const currentPage = auditPage?.page ?? page
  const totalElements = auditPage?.totalElements ?? 0

  function handleClearFilters() {
    setStudentFilter('')
    setActionFilter('')
    setPage(0)
  }

  function handleRefreshAll() {
    setAuditReloadToken((prev) => prev + 1)
    setRetentionReloadToken((prev) => prev + 1)
  }

  async function handleSimulateDryRun() {
    setRunningRetention(true)
    setRetentionError(null)
    setActionFeedback(null)
    try {
      const result = await executeDataRetention(true)
      setLastExecution(result)
      setActionFeedback(
        `Simulação concluída: ${result.eligibleCount} aluno(s) elegível(is). Nenhum dado foi excluído.`,
      )
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        clearLocalSession()
        navigate('/login', { replace: true })
        return
      }
      setRetentionError(
        err instanceof Error ? err.message : 'Não foi possível executar a simulação de expurgo.',
      )
    } finally {
      setRunningRetention(false)
    }
  }

  async function handleConfirmRealPurge() {
    if (!confirmChecked) return
    setRunningRetention(true)
    setRetentionError(null)
    setActionFeedback(null)
    try {
      const result = await executeDataRetention(false)
      setLastExecution(result)
      setConfirmOpen(false)
      setConfirmChecked(false)
      setActionFeedback(
        `Expurgo definitivo concluído: ${result.purgedCount} registro(s) removido(s) conforme a política LGPD.`,
      )
      setRetentionReloadToken((prev) => prev + 1)
      setAuditReloadToken((prev) => prev + 1)
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        clearLocalSession()
        navigate('/login', { replace: true })
        return
      }
      setRetentionError(
        err instanceof Error ? err.message : 'Não foi possível executar o expurgo definitivo.',
      )
    } finally {
      setRunningRetention(false)
    }
  }

  return (
    <AppShell
      breadcrumb="Painel › Governança"
      title="Governança & LGPD"
      metaBadge="LGPD"
      subtitle="Auditoria de acessos a dados sensíveis e política de retenção de alunos inativos."
      headerActions={
        <button
          type="button"
          onClick={handleRefreshAll}
          className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-mk-rule bg-white px-3 text-xs font-medium text-mk-ink transition hover:bg-mk-surface dark:border-mk-dark-rule dark:bg-mk-dark-elevated dark:text-mk-ivory dark:hover:border-white/25"
        >
          <RefreshCw
            className={`h-3.5 w-3.5 ${loadingAudit || loadingRetention ? 'animate-spin' : ''}`}
            aria-hidden="true"
          />
          <span className="hidden sm:inline">Atualizar</span>
        </button>
      }
    >
      {/* Top Bento KPI strip */}
      <section aria-label="Resumo de governança" className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-mk-rule bg-white p-5 dark:border-mk-dark-rule dark:bg-mk-dark-surface">
          <p className="text-[11px] font-medium uppercase tracking-[0.06em] text-mk-muted dark:text-mk-dark-muted">
            Registros de auditoria
          </p>
          <p className="mt-2 font-mono text-3xl font-medium tracking-tight text-mk-ink dark:text-mk-ivory">
            {loadingAudit && !auditPage ? '—' : totalElements}
          </p>
          <p className="mt-1 text-xs text-mk-muted dark:text-mk-dark-muted">
            {hasActiveFilters ? 'Total para os filtros atuais' : 'Eventos registrados no estúdio'}
          </p>
        </div>

        <div className="rounded-xl border border-mk-rule bg-white p-5 dark:border-mk-dark-rule dark:bg-mk-dark-surface">
          <div className="flex items-center justify-between gap-2">
            <p className="text-[11px] font-medium uppercase tracking-[0.06em] text-mk-muted dark:text-mk-dark-muted">
              Elegíveis para expurgo
            </p>
            {retentionPreview && (
              <span
                className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-medium ${
                  eligibleCount > 0
                    ? 'border-amber-200 bg-amber-50 text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-200'
                    : 'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-200'
                }`}
              >
                {eligibleCount > 0 ? 'Ação disponível' : 'Em conformidade'}
              </span>
            )}
          </div>
          <p className="mt-2 font-mono text-3xl font-medium tracking-tight text-mk-ink dark:text-mk-ivory">
            {loadingRetention && !retentionPreview ? '—' : eligibleCount}
          </p>
          <p className="mt-1 text-xs text-mk-muted dark:text-mk-dark-muted">
            Alunos inativos além do prazo configurado
          </p>
        </div>

        <div className="rounded-xl border border-mk-rule bg-white p-5 dark:border-mk-dark-rule dark:bg-mk-dark-surface">
          <div className="flex items-center justify-between gap-2">
            <p className="text-[11px] font-medium uppercase tracking-[0.06em] text-mk-muted dark:text-mk-dark-muted">
              Política de retenção
            </p>
            {retentionPreview && (
              <span
                className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-medium ${
                  retentionPreview.autoPurgeEnabled
                    ? 'border-mk-gold/50 bg-mk-gold/10 text-mk-ink dark:text-mk-gold'
                    : 'border-mk-rule bg-mk-surface text-mk-muted dark:border-mk-dark-rule dark:bg-mk-dark-elevated dark:text-mk-dark-muted'
                }`}
              >
                {retentionPreview.autoPurgeEnabled
                  ? 'Expurgo automático ativo'
                  : 'Expurgo automático desativado'}
              </span>
            )}
          </div>
          <p className="mt-2 font-mono text-3xl font-medium tracking-tight text-mk-ink dark:text-mk-ivory">
            {retentionPreview ? `${retentionPreview.inactiveDays} dias` : '—'}
          </p>
          <p className="mt-1 text-xs text-mk-muted dark:text-mk-dark-muted">
            {retentionPreview
              ? `Corte em ${formatDateBR(retentionPreview.cutoffDate)}`
              : 'Carregando política...'}
          </p>
        </div>
      </section>

      {/* Tabs */}
      <div
        role="tablist"
        aria-label="Seções de governança"
        className="mt-6 flex items-center gap-6 border-b border-mk-rule dark:border-mk-dark-rule"
      >
        <button
          id="tab-auditoria"
          type="button"
          role="tab"
          aria-selected={activeTab === 'audit'}
          aria-controls="panel-auditoria"
          onClick={() => setActiveTab('audit')}
          className={`relative -mb-[1px] flex items-center gap-2 border-b-2 px-1 py-3 text-sm transition ${
            activeTab === 'audit'
              ? 'border-mk-gold font-medium text-mk-ink dark:text-mk-ivory'
              : 'border-transparent font-normal text-mk-muted hover:text-mk-ink dark:text-mk-dark-muted dark:hover:text-mk-ivory'
          }`}
        >
          <FileSearch className="h-4 w-4" aria-hidden="true" />
          <span>Auditoria LGPD</span>
        </button>

        <button
          id="tab-retencao"
          type="button"
          role="tab"
          aria-selected={activeTab === 'retention'}
          aria-controls="panel-retencao"
          onClick={() => setActiveTab('retention')}
          className={`relative -mb-[1px] flex items-center gap-2 border-b-2 px-1 py-3 text-sm transition ${
            activeTab === 'retention'
              ? 'border-mk-gold font-medium text-mk-ink dark:text-mk-ivory'
              : 'border-transparent font-normal text-mk-muted hover:text-mk-ink dark:text-mk-dark-muted dark:hover:text-mk-ivory'
          }`}
        >
          <ShieldAlert className="h-4 w-4" aria-hidden="true" />
          <span>Retenção de Inativos</span>
          {eligibleCount > 0 && (
            <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-amber-100 px-1.5 font-mono text-[10px] font-medium text-amber-900 dark:bg-amber-950/60 dark:text-amber-200">
              {eligibleCount}
            </span>
          )}
        </button>

        <button
          id="tab-lembretes"
          type="button"
          role="tab"
          aria-selected={activeTab === 'reminders'}
          aria-controls="panel-lembretes"
          onClick={() => setActiveTab('reminders')}
          className={`relative -mb-[1px] flex items-center gap-2 border-b-2 px-1 py-3 text-sm transition ${
            activeTab === 'reminders'
              ? 'border-mk-gold font-medium text-mk-ink dark:text-mk-ivory'
              : 'border-transparent font-normal text-mk-muted hover:text-mk-ink dark:text-mk-dark-muted dark:hover:text-mk-ivory'
          }`}
        >
          <BellRing className="h-4 w-4" aria-hidden="true" />
          <span>Lembretes & Evasão</span>
        </button>
      </div>

      {/* Tab 1: Auditoria LGPD */}
      {activeTab === 'audit' && (
        <section
          id="panel-auditoria"
          role="tabpanel"
          aria-labelledby="tab-auditoria"
          className="mt-6 space-y-4"
        >
          {/* Filter bar */}
          <div className="flex flex-col gap-3 rounded-xl border border-mk-rule bg-white p-4 sm:flex-row sm:items-end dark:border-mk-dark-rule dark:bg-mk-dark-surface">
            <div className="flex-1">
              <label
                htmlFor="audit-student-filter"
                className="mb-1 block text-xs font-medium text-mk-muted dark:text-mk-dark-muted"
              >
                Aluno
              </label>
              <select
                id="audit-student-filter"
                aria-label="Filtrar por aluno"
                value={studentFilter}
                onChange={(e) => {
                  setStudentFilter(e.target.value)
                  setPage(0)
                }}
                className={SELECT_CLASS}
              >
                <option value="">Todos os alunos</option>
                {students.map((student) => (
                  <option key={student.id} value={student.id}>
                    {student.fullName}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex-1">
              <label
                htmlFor="audit-action-filter"
                className="mb-1 block text-xs font-medium text-mk-muted dark:text-mk-dark-muted"
              >
                Ação auditada
              </label>
              <select
                id="audit-action-filter"
                aria-label="Filtrar por ação"
                value={actionFilter}
                onChange={(e) => {
                  setActionFilter(e.target.value as AuditAction | '')
                  setPage(0)
                }}
                className={SELECT_CLASS}
              >
                <option value="">Todas as ações</option>
                {AUDIT_ACTIONS.map((action) => (
                  <option key={action} value={action}>
                    {AUDIT_ACTION_LABELS[action]}
                  </option>
                ))}
              </select>
            </div>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={handleClearFilters}
                className="h-9 shrink-0 rounded-lg border border-mk-rule bg-mk-surface px-3 text-xs font-medium text-mk-ink transition hover:bg-white dark:border-mk-dark-rule dark:bg-mk-dark-elevated dark:text-mk-ivory dark:hover:border-white/25"
              >
                Limpar filtros
              </button>
            )}
          </div>

          {auditError && (
            <div
              role="alert"
              className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-200"
            >
              {auditError}
            </div>
          )}

          {/* Audit log list */}
          <div className="overflow-hidden rounded-xl border border-mk-rule bg-white dark:border-mk-dark-rule dark:bg-mk-dark-surface">
            {loadingAudit ? (
              <div
                role="status"
                className="px-6 py-12 text-center text-sm text-mk-muted dark:text-mk-dark-muted"
              >
                Carregando trilha de auditoria...
              </div>
            ) : !auditPage || auditPage.content.length === 0 ? (
              <div className="px-6 py-12 text-center">
                <ShieldCheck
                  className="mx-auto h-8 w-8 text-mk-muted/60 dark:text-mk-dark-muted/60"
                  aria-hidden="true"
                />
                <p className="mt-3 text-sm font-medium text-mk-ink dark:text-mk-ivory">
                  Nenhum registro de auditoria encontrado para os filtros selecionados.
                </p>
                <p className="mt-1 text-xs text-mk-muted dark:text-mk-dark-muted">
                  Acessos a fichas, exportações, alterações e expurgos aparecerão aqui.
                </p>
              </div>
            ) : (
              <ul className="divide-y divide-mk-rule dark:divide-mk-dark-rule">
                {auditPage.content.map((item) => {
                  const removed = isRemovedStudentAction(item.action)
                  const studentName =
                    studentNameById.get(item.studentId) ?? `Aluno ${item.studentId.slice(0, 8)}`
                  return (
                    <li
                      key={item.id}
                      className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-start sm:justify-between"
                    >
                      <div className="min-w-0 space-y-1.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <span
                            className={`inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-medium ${getActionBadgeTone(item.action)}`}
                          >
                            {AUDIT_ACTION_LABELS[item.action]}
                          </span>
                          <span className="font-mono text-[11px] text-mk-muted dark:text-mk-dark-muted">
                            {item.action}
                          </span>
                        </div>

                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-mk-muted dark:text-mk-dark-muted">
                          <span>
                            <span className="font-medium text-mk-ink dark:text-mk-ivory">
                              {item.actorName}
                            </span>{' '}
                            ({item.actorEmail})
                          </span>
                          {item.actorIp && (
                            <span className="font-mono text-[11px]">IP: {item.actorIp}</span>
                          )}
                        </div>

                        <div className="text-xs">
                          {removed ? (
                            <span className="text-mk-muted dark:text-mk-dark-muted">
                              Titular removido ({item.studentId.slice(0, 8)})
                            </span>
                          ) : (
                            <Link
                              to={`/alunos/${item.studentId}`}
                              className="inline-flex items-center gap-1 font-medium text-mk-ink underline-offset-2 hover:text-mk-gold hover:underline dark:text-mk-ivory dark:hover:text-mk-gold"
                            >
                              <span>{studentName}</span>
                              <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
                            </Link>
                          )}
                        </div>

                        {item.details && (
                          <p className="rounded-lg border border-mk-rule bg-mk-surface/60 px-3 py-1.5 text-xs text-mk-ink dark:border-mk-dark-rule dark:bg-mk-dark-elevated/60 dark:text-mk-ivory">
                            {item.details}
                          </p>
                        )}
                      </div>

                      <time
                        dateTime={item.createdAt}
                        className="shrink-0 font-mono text-xs text-mk-muted dark:text-mk-dark-muted"
                      >
                        {formatDateTimeBR(item.createdAt)}
                      </time>
                    </li>
                  )
                })}
              </ul>
            )}

            {/* Pagination bar */}
            {auditPage && auditPage.content.length > 0 && (
              <div className="flex flex-col items-center justify-between gap-3 border-t border-mk-rule bg-mk-surface/40 px-5 py-3 sm:flex-row dark:border-mk-dark-rule dark:bg-mk-dark-elevated/40">
                <p className="font-mono text-xs text-mk-muted dark:text-mk-dark-muted">
                  Página {currentPage + 1} de {totalPages} · {totalElements} registro(s)
                </p>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={currentPage <= 0 || loadingAudit}
                    onClick={() => setPage((prev) => Math.max(0, prev - 1))}
                    className="inline-flex h-8 items-center gap-1 rounded-lg border border-mk-rule bg-white px-2.5 text-xs font-medium text-mk-ink transition hover:bg-mk-surface disabled:cursor-not-allowed disabled:opacity-40 dark:border-mk-dark-rule dark:bg-mk-dark-elevated dark:text-mk-ivory"
                  >
                    <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Anterior</span>
                  </button>

                  <button
                    type="button"
                    disabled={currentPage + 1 >= totalPages || loadingAudit}
                    onClick={() => setPage((prev) => prev + 1)}
                    className="inline-flex h-8 items-center gap-1 rounded-lg border border-mk-rule bg-white px-2.5 text-xs font-medium text-mk-ink transition hover:bg-mk-surface disabled:cursor-not-allowed disabled:opacity-40 dark:border-mk-dark-rule dark:bg-mk-dark-elevated dark:text-mk-ivory"
                  >
                    <span>Próxima</span>
                    <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              </div>
            )}
          </div>
        </section>
      )}

      {/* Tab 2: Retenção de Inativos */}
      {activeTab === 'retention' && (
        <section
          id="panel-retencao"
          role="tabpanel"
          aria-labelledby="tab-retencao"
          className="mt-6 space-y-5"
        >
          {retentionError && (
            <div
              role="alert"
              className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-200"
            >
              {retentionError}
            </div>
          )}

          {actionFeedback && (
            <div
              role="status"
              className="flex items-start gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-200"
            >
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{actionFeedback}</span>
            </div>
          )}

          {/* Policy summary & action controls */}
          <div className="rounded-xl border border-mk-rule bg-white p-5 dark:border-mk-dark-rule dark:bg-mk-dark-surface">
            <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
              <div className="space-y-2">
                <h2 className="font-display text-base font-medium text-mk-ink dark:text-mk-ivory">
                  Política de retenção de dados
                </h2>
                <p className="max-w-2xl text-xs leading-relaxed text-mk-muted dark:text-mk-dark-muted">
                  Alunos marcados como inativos há mais tempo que o prazo configurado tornam-se
                  elegíveis para expurgo definitivo conforme a LGPD. Recomendamos simular antes de
                  confirmar a exclusão permanente.
                </p>

                {retentionPreview && (
                  <dl className="mt-4 grid grid-cols-2 gap-3 pt-2 sm:grid-cols-4">
                    <div className="rounded-lg border border-mk-rule bg-mk-surface/50 px-3 py-2 dark:border-mk-dark-rule dark:bg-mk-dark-elevated/50">
                      <dt className="text-[11px] text-mk-muted dark:text-mk-dark-muted">
                        Prazo de inatividade
                      </dt>
                      <dd className="mt-0.5 font-mono text-sm font-medium text-mk-ink dark:text-mk-ivory">
                        {retentionPreview.inactiveDays} dias
                      </dd>
                    </div>
                    <div className="rounded-lg border border-mk-rule bg-mk-surface/50 px-3 py-2 dark:border-mk-dark-rule dark:bg-mk-dark-elevated/50">
                      <dt className="text-[11px] text-mk-muted dark:text-mk-dark-muted">
                        Data de corte
                      </dt>
                      <dd className="mt-0.5 font-mono text-sm font-medium text-mk-ink dark:text-mk-ivory">
                        {formatDateBR(retentionPreview.cutoffDate)}
                      </dd>
                    </div>
                    <div className="rounded-lg border border-mk-rule bg-mk-surface/50 px-3 py-2 dark:border-mk-dark-rule dark:bg-mk-dark-elevated/50">
                      <dt className="text-[11px] text-mk-muted dark:text-mk-dark-muted">
                        Lote máximo
                      </dt>
                      <dd className="mt-0.5 font-mono text-sm font-medium text-mk-ink dark:text-mk-ivory">
                        {retentionPreview.batchSize} por execução
                      </dd>
                    </div>
                    <div className="rounded-lg border border-mk-rule bg-mk-surface/50 px-3 py-2 dark:border-mk-dark-rule dark:bg-mk-dark-elevated/50">
                      <dt className="text-[11px] text-mk-muted dark:text-mk-dark-muted">
                        Expurgo automático
                      </dt>
                      <dd className="mt-0.5 text-sm font-medium text-mk-ink dark:text-mk-ivory">
                        {retentionPreview.autoPurgeEnabled ? 'Ativo' : 'Desativado'}
                      </dd>
                    </div>
                  </dl>
                )}
              </div>

              <div className="flex shrink-0 flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={runningRetention || loadingRetention}
                  onClick={() => void handleSimulateDryRun()}
                  className="inline-flex h-9 items-center gap-2 rounded-lg border border-mk-input bg-white px-3.5 text-xs font-medium text-mk-ink transition hover:bg-mk-surface disabled:cursor-not-allowed disabled:opacity-50 dark:border-mk-dark-rule dark:bg-mk-dark-elevated dark:text-mk-ivory dark:hover:border-white/25"
                >
                  <FileSearch className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Simular expurgo (dry-run)</span>
                </button>

                <button
                  type="button"
                  disabled={
                    runningRetention ||
                    loadingRetention ||
                    !retentionPreview ||
                    retentionPreview.eligibleCount === 0
                  }
                  onClick={() => {
                    setConfirmChecked(false)
                    setConfirmOpen(true)
                  }}
                  className="inline-flex h-9 items-center gap-2 rounded-lg border border-rose-300 bg-rose-600 px-3.5 text-xs font-medium text-white transition hover:bg-rose-700 disabled:cursor-not-allowed disabled:opacity-45 dark:border-rose-800 dark:bg-rose-700 dark:hover:bg-rose-600"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Executar expurgo definitivo</span>
                </button>
              </div>
            </div>

            {/* 2-step confirmation dialog inline */}
            {confirmOpen && (
              <div
                role="alertdialog"
                aria-labelledby="retention-confirm-title"
                className="mt-5 rounded-xl border border-rose-300 bg-rose-50/80 p-4 dark:border-rose-900/70 dark:bg-rose-950/40"
              >
                <div className="flex items-start gap-3">
                  <AlertTriangle
                    className="mt-0.5 h-5 w-5 shrink-0 text-rose-700 dark:text-rose-300"
                    aria-hidden="true"
                  />
                  <div className="flex-1 space-y-3">
                    <div>
                      <h3
                        id="retention-confirm-title"
                        className="text-sm font-semibold text-rose-900 dark:text-rose-100"
                      >
                        Atenção: operação irreversível
                      </h3>
                      <p className="mt-1 text-xs text-rose-800 dark:text-rose-200">
                        Esta ação excluirá permanentemente os dados pessoais, anamneses, sessões e
                        demais registros vinculados aos{' '}
                        <span className="font-mono font-semibold">{eligibleCount}</span> aluno(s)
                        inativo(s) elegível(is) (limitado ao lote máximo de{' '}
                        <span className="font-mono">{retentionPreview?.batchSize ?? 0}</span>).
                      </p>
                    </div>

                    <label className="flex cursor-pointer items-start gap-2.5 text-xs font-medium text-rose-900 dark:text-rose-100">
                      <input
                        type="checkbox"
                        checked={confirmChecked}
                        onChange={(e) => setConfirmChecked(e.target.checked)}
                        className="mt-0.5 h-4 w-4 rounded border-rose-400 text-rose-600 focus:ring-rose-500"
                      />
                      <span>
                        Confirmo que desejo excluir permanentemente os dados dos alunos inativos
                        elegíveis conforme a LGPD
                      </span>
                    </label>

                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      <button
                        type="button"
                        disabled={!confirmChecked || runningRetention}
                        onClick={() => void handleConfirmRealPurge()}
                        className="inline-flex h-9 items-center gap-2 rounded-lg bg-rose-700 px-3.5 text-xs font-medium text-white transition hover:bg-rose-800 disabled:cursor-not-allowed disabled:opacity-45"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>
                          {runningRetention ? 'Executando...' : 'Confirmar expurgo definitivo'}
                        </span>
                      </button>

                      <button
                        type="button"
                        disabled={runningRetention}
                        onClick={() => {
                          setConfirmOpen(false)
                          setConfirmChecked(false)
                        }}
                        className="inline-flex h-9 items-center rounded-lg border border-mk-rule bg-white px-3.5 text-xs font-medium text-mk-ink transition hover:bg-mk-surface dark:border-mk-dark-rule dark:bg-mk-dark-elevated dark:text-mk-ivory"
                      >
                        Cancelar
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Last execution summary */}
          {lastExecution && (
            <div className="rounded-xl border border-mk-rule bg-white p-5 dark:border-mk-dark-rule dark:bg-mk-dark-surface">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span
                    className={`inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-medium ${
                      lastExecution.dryRun
                        ? 'border-amber-200 bg-amber-50 text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-200'
                        : 'border-rose-200 bg-rose-50 text-rose-800 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-200'
                    }`}
                  >
                    {lastExecution.dryRun ? 'Simulação (dry-run)' : 'Expurgo definitivo executado'}
                  </span>
                  <span className="font-mono text-xs text-mk-muted dark:text-mk-dark-muted">
                    {formatDateTimeBR(lastExecution.executedAt)}
                  </span>
                </div>
                <p className="font-mono text-xs text-mk-ink dark:text-mk-ivory">
                  Elegíveis: {lastExecution.eligibleCount} · Excluídos:{' '}
                  {lastExecution.purgedCount}
                </p>
              </div>

              {lastExecution.purgedStudentIds.length > 0 && (
                <div className="mt-3">
                  <p className="mb-1.5 text-[11px] font-medium uppercase tracking-[0.05em] text-mk-muted dark:text-mk-dark-muted">
                    IDs processados ({lastExecution.purgedStudentIds.length})
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {lastExecution.purgedStudentIds.map((id) => (
                      <span
                        key={id}
                        className="rounded border border-mk-rule bg-mk-surface px-2 py-0.5 font-mono text-[11px] text-mk-ink dark:border-mk-dark-rule dark:bg-mk-dark-elevated dark:text-mk-ivory"
                      >
                        {id}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Candidates list */}
          <div className="overflow-hidden rounded-xl border border-mk-rule bg-white dark:border-mk-dark-rule dark:bg-mk-dark-surface">
            <div className="border-b border-mk-rule px-5 py-3.5 dark:border-mk-dark-rule">
              <h3 className="text-sm font-medium text-mk-ink dark:text-mk-ivory">
                Candidatos ao expurgo
              </h3>
            </div>

            {loadingRetention ? (
              <div
                role="status"
                className="px-6 py-12 text-center text-sm text-mk-muted dark:text-mk-dark-muted"
              >
                Carregando lista de candidatos...
              </div>
            ) : !retentionPreview || retentionPreview.candidates.length === 0 ? (
              <div className="px-6 py-12 text-center">
                <ShieldCheck
                  className="mx-auto h-8 w-8 text-mk-emerald/80"
                  aria-hidden="true"
                />
                <p className="mt-3 text-sm font-medium text-mk-ink dark:text-mk-ivory">
                  Nenhum aluno inativo elegível para expurgo no momento.
                </p>
                <p className="mt-1 text-xs text-mk-muted dark:text-mk-dark-muted">
                  Todos os cadastros estão dentro do prazo de retenção configurado.
                </p>
              </div>
            ) : (
              <ul className="divide-y divide-mk-rule dark:divide-mk-dark-rule">
                {retentionPreview.candidates.map((candidate) => (
                  <li
                    key={candidate.studentId}
                    className="flex flex-col gap-2 px-5 py-4 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="min-w-0">
                      <Link
                        to={`/alunos/${candidate.studentId}`}
                        className="inline-flex items-center gap-1 text-sm font-medium text-mk-ink underline-offset-2 hover:text-mk-gold hover:underline dark:text-mk-ivory dark:hover:text-mk-gold"
                      >
                        <span>{candidate.fullName}</span>
                        <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </Link>
                      <p className="mt-0.5 text-xs text-mk-muted dark:text-mk-dark-muted">
                        Inativado em {formatDateBR(candidate.inactivatedAt)}
                      </p>
                    </div>

                    <span className="inline-flex w-fit items-center rounded-md border border-amber-200 bg-amber-50 px-2.5 py-1 font-mono text-xs font-medium text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-200">
                      {candidate.daysInactive} dias inativo
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>
      )}

      {/* Tab 3: Lembretes & Evasão */}
      {activeTab === 'reminders' && <RemindersTab />}
    </AppShell>
  )
}
