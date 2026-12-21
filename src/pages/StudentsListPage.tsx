import { useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import {
  AlertTriangle,
  ArrowRight,
  CalendarPlus,
  Copy,
  Loader2,
  MessageCircle,
  Search,
  Users,
  Wallet,
} from 'lucide-react'
import { AppShell } from '../components/AppShell'
import { StatusBadge } from '../components/StatusBadge'
import { ApiError } from '../services/api'
import { getStoredAdminUser, isInstructorUser } from '../services/authService'
import { fetchMonthlyBilling, type MonthlyBillingSummary } from '../services/billingService'
import { fetchStudents, fetchStudentsSummary } from '../services/studentService'
import {
  PRIMARY_GOAL_LABELS,
  type PagedResponse,
  type StudentListItem,
  type StudentStatus,
  type StudentSummaryCounts,
} from '../types/anamnesis'
import { buildWhatsAppUrl, formatDateBR, formatPhone } from '../utils/formatters'

type StudentBillingStatus = 'OVERDUE' | 'PENDING' | 'PAID'

const BILLING_PILL_CONFIG: Record<StudentBillingStatus, { label: string; dotClass: string }> = {
  PAID: { label: 'Em dia', dotClass: 'bg-mk-emerald' },
  PENDING: { label: 'Cobrança pendente', dotClass: 'bg-mk-gold' },
  OVERDUE: { label: 'Mensalidade em atraso', dotClass: 'bg-mk-crimson' },
}

function getCurrentYearMonth(): string {
  const now = new Date()
  const year = now.getFullYear()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  return `${year}-${month}`
}

export function StudentsListPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const adminUser = getStoredAdminUser()
  const isInstructor = isInstructorUser(adminUser)
  const currentMonth = useMemo(() => getCurrentYearMonth(), [])

  const [summary, setSummary] = useState<StudentSummaryCounts | null>(null)
  const [data, setData] = useState<PagedResponse<StudentListItem> | null>(null)
  const [monthlyBilling, setMonthlyBilling] = useState<MonthlyBillingSummary | null>(null)
  const [searchInput, setSearchInput] = useState(() => searchParams.get('search') || '')
  const [debouncedSearch, setDebouncedSearch] = useState(() => searchParams.get('search') || '')
  const [statusFilter, setStatusFilter] = useState<StudentStatus | ''>('')
  const [onlyHealthAlerts, setOnlyHealthAlerts] = useState(false)
  const [page, setPage] = useState(0)
  const queryKey = `${debouncedSearch}|${statusFilter}|${onlyHealthAlerts}|${page}`
  const [loadedKey, setLoadedKey] = useState<string | null>(null)
  const loading = loadedKey !== queryKey
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (searchInput === debouncedSearch) return
    const timer = window.setTimeout(() => {
      setDebouncedSearch(searchInput)
      setPage(0)
    }, 300)
    return () => window.clearTimeout(timer)
  }, [searchInput, debouncedSearch])

  useEffect(() => {
    let cancelled = false

    Promise.all([
      fetchStudentsSummary(),
      fetchStudents({
        search: debouncedSearch,
        status: statusFilter,
        onlyHealthAlerts,
        page,
        size: 20,
      }),
    ])
      .then(([summaryRes, listRes]) => {
        if (cancelled) return
        setSummary(summaryRes)
        setData(listRes)
        setError(null)
      })
      .catch((err: unknown) => {
        if (cancelled) return
        if (err instanceof ApiError && err.status === 401) {
          return
        }
        setError(err instanceof Error ? err.message : 'Erro ao carregar lista de alunos.')
      })
      .finally(() => {
        if (!cancelled) {
          setLoadedKey(queryKey)
        }
      })

    return () => {
      cancelled = true
    }
  }, [debouncedSearch, statusFilter, onlyHealthAlerts, page, queryKey])

  useEffect(() => {
    if (isInstructor) return
    let cancelled = false

    fetchMonthlyBilling({ referenceMonth: currentMonth })
      .then((res) => {
        if (!cancelled) setMonthlyBilling(res)
      })
      .catch(() => {
        // Indicador financeiro complementar; não bloqueia a listagem de alunos
      })

    return () => {
      cancelled = true
    }
  }, [isInstructor, currentMonth])

  const billingStatusByStudentId = useMemo(() => {
    const map = new Map<string, StudentBillingStatus>()
    if (!monthlyBilling) return map

    for (const payment of monthlyBilling.payments) {
      if (payment.status === 'CANCELED') continue
      const current = map.get(payment.studentId)
      if (payment.overdue) {
        map.set(payment.studentId, 'OVERDUE')
      } else if (payment.status === 'PENDING') {
        if (current !== 'OVERDUE') {
          map.set(payment.studentId, 'PENDING')
        }
      } else if (payment.status === 'PAID' && !current) {
        map.set(payment.studentId, 'PAID')
      }
    }

    return map
  }, [monthlyBilling])

  const hasActiveFilters = Boolean(debouncedSearch || statusFilter || onlyHealthAlerts)

  function handleClearFilters() {
    setSearchInput('')
    setDebouncedSearch('')
    setStatusFilter('')
    setOnlyHealthAlerts(false)
    setPage(0)
    if (searchParams.has('search')) {
      const next = new URLSearchParams(searchParams)
      next.delete('search')
      setSearchParams(next, { replace: true })
    }
  }

  async function handleCopyRegistrationLink() {
    const url = `${window.location.origin}/cadastro`
    try {
      await navigator.clipboard.writeText(url)
    } catch {
      window.prompt('Copie o link de auto-cadastro:', url)
    }
  }

  return (
    <AppShell
      breadcrumb="Painel › Alunos"
      title="Alunos cadastrados"
      subtitle={
        isInstructor
          ? 'Painel do Instrutor · Piracaia — SP'
          : 'Painel do Personal · Piracaia — SP'
      }
      maxWidthClass="max-w-5xl"
    >
      <div className="space-y-4">
        <div
          role="group"
          aria-label="Filtrar alunos por status"
          className="flex flex-wrap gap-2"
        >
          {(
            [
              { value: '', label: 'Todos', count: summary?.total },
              { value: 'NEW', label: 'Novos', count: summary?.newCount },
              { value: 'ACTIVE', label: 'Ativos', count: summary?.activeCount },
              { value: 'INACTIVE', label: 'Inativos', count: summary?.inactiveCount },
            ] as const
          ).map((tab) => {
            const active = statusFilter === tab.value && !onlyHealthAlerts
            return (
              <button
                key={tab.label}
                type="button"
                aria-pressed={active}
                onClick={() => {
                  setStatusFilter(tab.value)
                  setOnlyHealthAlerts(false)
                  setPage(0)
                }}
                className={`inline-flex items-center gap-2 rounded-lg border px-3 py-1.5 text-xs font-medium transition ${
                  active
                    ? 'border-mk-ink bg-mk-ink text-white dark:border-mk-ivory dark:bg-mk-ivory dark:text-mk-ink'
                    : 'border-mk-rule bg-white text-mk-ink hover:border-mk-ink/40 dark:border-mk-dark-rule dark:bg-mk-dark-surface dark:text-mk-ivory dark:hover:border-mk-gold/50'
                }`}
              >
                <span>{tab.label}</span>
                {tab.count !== undefined && (
                  <span
                    className={`rounded-md px-1.5 py-0.5 font-mono text-[10px] ${
                      active
                        ? 'bg-white/15 text-white dark:bg-mk-ink/15 dark:text-mk-ink'
                        : 'bg-mk-surface text-mk-muted dark:bg-mk-dark-elevated dark:text-mk-dark-muted'
                    }`}
                  >
                    {tab.count}
                  </span>
                )}
              </button>
            )
          })}

          <button
            type="button"
            aria-pressed={onlyHealthAlerts}
            onClick={() => {
              setOnlyHealthAlerts((prev) => !prev)
              setPage(0)
            }}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition ${
              onlyHealthAlerts
                ? 'border-mk-amber bg-mk-amber text-white'
                : 'border-mk-amber/30 bg-mk-amber/10 text-mk-amber hover:border-mk-amber/60'
            }`}
          >
            <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Alertas de saúde</span>
            {summary && (
              <span
                className={`rounded-md px-1.5 py-0.5 font-mono text-[10px] ${
                  onlyHealthAlerts
                    ? 'bg-white/20 text-white'
                    : 'bg-mk-amber/15 text-mk-amber'
                }`}
              >
                {summary.withHealthAlertsCount}
              </span>
            )}
          </button>
        </div>

        <div className="relative">
          <Search
            aria-hidden="true"
            className="pointer-events-none absolute left-3.5 top-2.5 h-4 w-4 text-mk-muted dark:text-mk-dark-muted"
          />
          <input
            id="students-search"
            type="search"
            aria-label="Buscar aluno por nome ou WhatsApp"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Buscar aluno por nome ou WhatsApp..."
            className="w-full rounded-xl border border-mk-rule bg-white py-2.5 pl-10 pr-4 text-sm text-mk-ink placeholder:text-mk-muted/70 focus:border-mk-ink focus:outline-none dark:border-mk-dark-rule dark:bg-mk-dark-surface dark:text-mk-ivory dark:placeholder:text-mk-dark-muted/70 dark:focus:border-mk-gold"
          />
        </div>

        <div>
          {error && (
            <div
              role="alert"
              className="mb-4 rounded-xl border border-mk-crimson/30 bg-mk-crimson/5 p-4 text-sm text-mk-crimson dark:border-mk-crimson/40 dark:bg-mk-crimson/10"
            >
              {error}
            </div>
          )}

          {loading ? (
            <div className="flex flex-col items-center justify-center rounded-xl border border-mk-rule bg-white py-16 text-mk-muted dark:border-mk-dark-rule dark:bg-mk-dark-surface dark:text-mk-dark-muted">
              <Loader2 className="h-5 w-5 animate-spin text-mk-gold" aria-hidden="true" />
              <p className="mt-2 text-xs">Carregando alunos...</p>
            </div>
          ) : data && data.content.length > 0 ? (
            <div className="space-y-3">
              {data.content.map((student) => {
                const alerts = student.healthAlerts || []
                const visibleAlerts = alerts.slice(0, 3)
                const remainingAlerts = alerts.length - visibleAlerts.length
                const billingStatus = !isInstructor
                  ? billingStatusByStudentId.get(student.id)
                  : undefined
                const billingPill = billingStatus ? BILLING_PILL_CONFIG[billingStatus] : null

                return (
                  <article
                    key={student.id}
                    className="rounded-xl border border-mk-rule bg-white p-5 transition hover:border-mk-ink/30 dark:border-mk-dark-rule dark:bg-mk-dark-surface dark:hover:border-mk-gold/40"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <Link
                            to={`/alunos/${student.id}`}
                            className="font-display text-lg font-medium text-mk-ink transition hover:text-mk-gold-text dark:text-mk-ivory dark:hover:text-mk-gold"
                          >
                            {student.fullName}
                          </Link>
                          <StatusBadge status={student.status} />
                          {billingPill && (
                            <Link
                              to={`/alunos/${student.id}?tab=billing`}
                              className="inline-flex items-center gap-1.5 rounded-full border border-mk-rule bg-mk-surface/50 px-2.5 py-0.5 text-xs font-medium text-mk-ink transition hover:border-mk-ink/40 dark:border-mk-dark-rule dark:bg-mk-dark-elevated dark:text-mk-ivory"
                            >
                              <span
                                className={`h-1.5 w-1.5 shrink-0 rounded-full ${billingPill.dotClass}`}
                                aria-hidden="true"
                              />
                              <span>{billingPill.label}</span>
                            </Link>
                          )}
                        </div>

                        <p className="mt-1 text-xs text-mk-muted dark:text-mk-dark-muted">
                          <span className="font-mono">{student.age}</span> anos ·{' '}
                          <span className="font-mono">{formatPhone(student.phone)}</span> · Cadastro
                          em <span className="font-mono">{formatDateBR(student.createdAt)}</span>
                        </p>
                      </div>
                    </div>

                    {(student.primaryGoal || student.intendedWeeklyFrequency) && (
                      <div className="mt-3 flex flex-wrap items-center gap-2">
                        {student.primaryGoal && (
                          <span className="rounded-lg border border-mk-rule bg-mk-surface/60 px-2.5 py-1 text-xs text-mk-ink dark:border-mk-dark-rule dark:bg-mk-dark-elevated dark:text-mk-ivory">
                            {student.primaryGoal === 'OTHER' && student.primaryGoalOther
                              ? student.primaryGoalOther
                              : PRIMARY_GOAL_LABELS[student.primaryGoal]}
                          </span>
                        )}
                        {student.intendedWeeklyFrequency && (
                          <span className="rounded-lg border border-mk-rule bg-mk-surface/60 px-2.5 py-1 font-mono text-xs text-mk-muted dark:border-mk-dark-rule dark:bg-mk-dark-elevated dark:text-mk-dark-muted">
                            {student.intendedWeeklyFrequency}x/semana
                          </span>
                        )}
                      </div>
                    )}

                    {student.hasHealthAlerts && (
                      <div className="mt-3.5 rounded-lg border border-mk-amber/30 bg-mk-amber/10 p-3">
                        <p className="flex items-center gap-1.5 text-xs font-medium text-mk-amber">
                          <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                          <span>Alertas de Saúde ({student.healthAlertsCount})</span>
                        </p>
                        {visibleAlerts.length > 0 && (
                          <ul className="mt-1.5 list-disc space-y-0.5 pl-4 text-xs text-mk-ink/85 dark:text-mk-ivory/85">
                            {visibleAlerts.map((alert, idx) => (
                              <li key={idx}>{alert}</li>
                            ))}
                          </ul>
                        )}
                        {remainingAlerts > 0 && (
                          <p className="mt-1 text-[11px] font-medium text-mk-amber">
                            + {remainingAlerts}{' '}
                            {remainingAlerts === 1 ? 'alerta na ficha' : 'alertas na ficha'}
                          </p>
                        )}
                      </div>
                    )}

                    <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-mk-rule pt-3.5 dark:border-mk-dark-rule">
                      <div className="flex flex-wrap items-center gap-2">
                        <a
                          href={buildWhatsAppUrl(
                            student.phone,
                            `Olá ${student.fullName.split(' ')[0]}, tudo bem? Aqui é do MK STUDIO!`,
                          )}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-mk-rule bg-white px-2.5 text-xs font-medium text-mk-emerald transition hover:border-mk-emerald/50 dark:border-mk-dark-rule dark:bg-mk-dark-elevated"
                        >
                          <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>WhatsApp</span>
                        </a>

                        {isInstructor ? (
                          <Link
                            to={`/agenda?studentId=${student.id}`}
                            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-mk-rule bg-white px-2.5 text-xs font-medium text-mk-ink transition hover:border-mk-ink/40 dark:border-mk-dark-rule dark:bg-mk-dark-elevated dark:text-mk-ivory"
                          >
                            <CalendarPlus className="h-3.5 w-3.5 text-mk-gold" aria-hidden="true" />
                            <span>Agenda</span>
                          </Link>
                        ) : (
                          <>
                            <Link
                              to={`/agenda?studentId=${student.id}&new=1`}
                              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-mk-rule bg-white px-2.5 text-xs font-medium text-mk-ink transition hover:border-mk-ink/40 dark:border-mk-dark-rule dark:bg-mk-dark-elevated dark:text-mk-ivory"
                            >
                              <CalendarPlus className="h-3.5 w-3.5 text-mk-gold" aria-hidden="true" />
                              <span>Agendar</span>
                            </Link>
                            <Link
                              to={`/alunos/${student.id}?tab=billing`}
                              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-mk-rule bg-white px-2.5 text-xs font-medium text-mk-ink transition hover:border-mk-ink/40 dark:border-mk-dark-rule dark:bg-mk-dark-elevated dark:text-mk-ivory"
                            >
                              <Wallet className="h-3.5 w-3.5 text-mk-muted dark:text-mk-dark-muted" aria-hidden="true" />
                              <span>Financeiro</span>
                            </Link>
                          </>
                        )}
                      </div>

                      <Link
                        to={`/alunos/${student.id}`}
                        className="inline-flex items-center gap-1 text-xs font-medium text-mk-ink transition hover:text-mk-gold-text dark:text-mk-ivory dark:hover:text-mk-gold"
                      >
                        <span>Ver ficha</span>
                        <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </Link>
                    </div>
                  </article>
                )
              })}

              {data.totalPages > 1 && (
                <div className="flex items-center justify-between pt-3">
                  <button
                    type="button"
                    disabled={page === 0}
                    onClick={() => setPage((p) => Math.max(0, p - 1))}
                    className="inline-flex h-8 items-center rounded-lg border border-mk-rule bg-white px-3 text-xs font-medium text-mk-ink disabled:opacity-40 dark:border-mk-dark-rule dark:bg-mk-dark-surface dark:text-mk-ivory"
                  >
                    Anterior
                  </button>
                  <span className="font-mono text-xs text-mk-muted dark:text-mk-dark-muted">
                    Página {data.page + 1} de {data.totalPages}
                  </span>
                  <button
                    type="button"
                    disabled={page + 1 >= data.totalPages}
                    onClick={() => setPage((p) => p + 1)}
                    className="inline-flex h-8 items-center rounded-lg border border-mk-rule bg-white px-3 text-xs font-medium text-mk-ink disabled:opacity-40 dark:border-mk-dark-rule dark:bg-mk-dark-surface dark:text-mk-ivory"
                  >
                    Próxima
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className="rounded-xl border border-dashed border-mk-rule bg-white p-10 text-center dark:border-mk-dark-rule dark:bg-mk-dark-surface">
              <Users className="mx-auto h-6 w-6 text-mk-muted dark:text-mk-dark-muted" aria-hidden="true" />
              <h3 className="mt-3 font-display text-base font-medium text-mk-ink dark:text-mk-ivory">
                Nenhum aluno encontrado
              </h3>
              <p className="mt-1 text-xs text-mk-muted dark:text-mk-dark-muted">
                {hasActiveFilters
                  ? 'Nenhum resultado corresponde aos filtros atuais.'
                  : 'Envie o link de auto-cadastro pelo WhatsApp para começar a receber as fichas dos alunos aqui.'}
              </p>
              <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
                {hasActiveFilters && (
                  <button
                    type="button"
                    onClick={handleClearFilters}
                    className="inline-flex h-9 items-center rounded-lg border border-mk-rule bg-white px-3.5 text-xs font-medium text-mk-ink transition hover:border-mk-ink dark:border-mk-dark-rule dark:bg-mk-dark-elevated dark:text-mk-ivory"
                  >
                    Limpar filtros
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleCopyRegistrationLink}
                  className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-mk-ink px-4 text-xs font-medium text-white transition hover:bg-mk-ink/90 dark:bg-mk-ivory dark:text-mk-ink dark:hover:bg-white"
                >
                  <Copy className="h-3.5 w-3.5 text-mk-gold" aria-hidden="true" />
                  <span>Copiar link de cadastro</span>
                </button>
              </div>
            </div>
          )}
        </div>

        <p className="pt-6 text-center font-mono text-[11px] tracking-[0.06em] text-mk-muted dark:text-mk-dark-muted">
          MK STUDIO · Piracaia — SP
        </p>
      </div>
    </AppShell>
  )
}
