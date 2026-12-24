import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  ArrowRight,
  Calendar,
  Check,
  CheckCircle2,
  Loader2,
  MessageCircle,
  NotebookPen,
  Plus,
  Search,
  UserCheck,
  X,
} from 'lucide-react'
import { AppShell } from '../components/AppShell'
import { ApiError } from '../services/api'
import { getStoredAdminUser, isInstructorUser } from '../services/authService'
import {
  fetchMonthlyBilling,
  formatCurrencyBRL,
  markPaymentPaid,
  type MonthlyBillingSummary,
  type PaymentItem,
} from '../services/billingService'
import {
  fetchChurnRiskStudents,
  type ChurnRiskStudent,
} from '../services/reminderService'
import {
  TRAINING_SESSION_STATUS_LABELS,
  listTrainingSessions,
  updateSessionAttendance,
  type TrainingSessionItem,
  type TrainingSessionStatus,
} from '../services/scheduleService'
import {
  fetchReassessmentsDue,
  fetchStudents,
  fetchStudentsSummary,
  updateStudentStatus,
} from '../services/studentService'
import {
  PRIMARY_GOAL_LABELS,
  type ReassessmentDueStudent,
  type StudentListItem,
  type StudentSummaryCounts,
} from '../types/anamnesis'
import { buildWhatsAppUrl, formatDateBR } from '../utils/formatters'

function toIsoDate(date: Date): string {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

function toYearMonth(date: Date): string {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  return `${year}-${month}`
}

function getCurrentWeekDays(): Array<{ iso: string; label: string }> {
  const now = new Date()
  const dayOfWeek = now.getDay()
  const diffToMonday = dayOfWeek === 0 ? -6 : 1 - dayOfWeek
  const monday = new Date(now.getFullYear(), now.getMonth(), now.getDate() + diffToMonday)
  const labels = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom']
  return labels.map((label, idx) => {
    const day = new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + idx)
    return { iso: toIsoDate(day), label }
  })
}

function formatShortBadgeDate(date: Date): string {
  const weekday = new Intl.DateTimeFormat('pt-BR', { weekday: 'short' })
    .format(date)
    .replace('.', '')
    .toUpperCase()
  const day = String(date.getDate()).padStart(2, '0')
  const month = new Intl.DateTimeFormat('pt-BR', { month: 'short' })
    .format(date)
    .replace('.', '')
    .toUpperCase()
  return `${weekday} ${day} ${month}`
}

function formatMonthName(date: Date): string {
  const name = new Intl.DateTimeFormat('pt-BR', { month: 'long' }).format(date)
  return name.charAt(0).toUpperCase() + name.slice(1)
}

function formatTimeShort(raw: string): string {
  return raw.slice(0, 5)
}

function formatShortDayMonth(isoDate: string): string {
  const [, month, day] = isoDate.split('-')
  return `${day}/${month}`
}

const SESSION_DOT_CLASS: Record<TrainingSessionStatus, string> = {
  SCHEDULED: 'bg-mk-gold',
  COMPLETED: 'bg-mk-emerald',
  MISSED: 'bg-mk-crimson',
  CANCELED: 'bg-mk-muted/60',
}

export function DashboardPage() {
  const navigate = useNavigate()
  const adminUser = getStoredAdminUser()
  const isInstructor = isInstructorUser(adminUser)

  const today = useMemo(() => new Date(), [])
  const todayIso = useMemo(() => toIsoDate(today), [today])
  const currentMonth = useMemo(() => toYearMonth(today), [today])
  const weekDays = useMemo(() => getCurrentWeekDays(), [])
  const weekFrom = weekDays[0].iso
  const weekTo = weekDays[6].iso
  const dateBadge = useMemo(() => formatShortBadgeDate(today), [today])
  const monthLabel = useMemo(() => formatMonthName(today), [today])

  const [quickSearch, setQuickSearch] = useState('')
  const [reloadCount, setReloadCount] = useState(0)
  const [loadedKey, setLoadedKey] = useState<string | null>(null)
  const queryKey = String(reloadCount)
  const loading = loadedKey !== queryKey

  const [summary, setSummary] = useState<StudentSummaryCounts | null>(null)
  const [newStudents, setNewStudents] = useState<StudentListItem[]>([])
  const [activeStudents, setActiveStudents] = useState<StudentListItem[]>([])
  const [sessions, setSessions] = useState<TrainingSessionItem[]>([])
  const [billing, setBilling] = useState<MonthlyBillingSummary | null>(null)
  const [reassessmentsDue, setReassessmentsDue] = useState<ReassessmentDueStudent[]>([])
  const [reassessmentFilter, setReassessmentFilter] = useState<'60' | '90'>('60')
  const [churnRisk, setChurnRisk] = useState<ChurnRiskStudent[]>([])
  const [churnFilter, setChurnFilter] = useState<'14' | '30'>('14')

  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [feedbackMessage, setFeedbackMessage] = useState<string | null>(null)
  const [busySessionId, setBusySessionId] = useState<string | null>(null)
  const [busyStudentId, setBusyStudentId] = useState<string | null>(null)
  const [busyPaymentId, setBusyPaymentId] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false

    async function loadDashboard() {
      try {
        const [summaryRes, newRes, activeRes, sessionsRes, billingRes, dueRes, churnRes] = await Promise.all([
          fetchStudentsSummary().catch((err: unknown) => {
            if (err instanceof ApiError && err.status === 401) throw err
            return null
          }),
          fetchStudents({ status: 'NEW', page: 0, size: 5 }).catch((err: unknown) => {
            if (err instanceof ApiError && err.status === 401) throw err
            return null
          }),
          fetchStudents({ status: 'ACTIVE', page: 0, size: 50 }).catch((err: unknown) => {
            if (err instanceof ApiError && err.status === 401) throw err
            return null
          }),
          listTrainingSessions({ from: weekFrom, to: weekTo }).catch((err: unknown) => {
            if (err instanceof ApiError && err.status === 401) throw err
            return [] as TrainingSessionItem[]
          }),
          isInstructor
            ? Promise.resolve(null)
            : fetchMonthlyBilling({ referenceMonth: currentMonth }).catch((err: unknown) => {
                if (err instanceof ApiError && err.status === 401) throw err
                return null
              }),
          fetchReassessmentsDue().catch((err: unknown) => {
            if (err instanceof ApiError && err.status === 401) throw err
            return [] as ReassessmentDueStudent[]
          }),
          fetchChurnRiskStudents().catch((err: unknown) => {
            if (err instanceof ApiError && err.status === 401) throw err
            return [] as ChurnRiskStudent[]
          }),
        ])

        if (cancelled) return
        setSummary(summaryRes)
        setNewStudents(newRes?.content ?? [])
        setActiveStudents(activeRes?.content ?? [])
        setSessions(sessionsRes)
        setBilling(billingRes)
        setReassessmentsDue(dueRes)
        setChurnRisk(churnRes)
        setErrorMessage(null)
      } catch (err) {
        if (cancelled) return
        if (err instanceof ApiError && err.status === 401) {
          return
        }
        setErrorMessage(
          err instanceof Error ? err.message : 'Não foi possível carregar o painel.',
        )
      } finally {
        if (!cancelled) {
          setLoadedKey(queryKey)
        }
      }
    }

    void loadDashboard()
    return () => {
      cancelled = true
    }
  }, [weekFrom, weekTo, currentMonth, isInstructor, queryKey])

  function showFeedback(message: string) {
    setFeedbackMessage(message)
    window.setTimeout(() => setFeedbackMessage(null), 3500)
  }

  function handleQuickSearchSubmit(e: FormEvent) {
    e.preventDefault()
    const trimmed = quickSearch.trim()
    navigate(trimmed ? `/alunos?search=${encodeURIComponent(trimmed)}` : '/alunos')
  }

  const healthAlertsByStudentId = useMemo(() => {
    const map = new Map<string, string>()
    for (const student of [...activeStudents, ...newStudents]) {
      if (student.hasHealthAlerts && student.healthAlerts.length > 0) {
        map.set(student.id, student.healthAlerts[0])
      } else if (student.hasHealthAlerts) {
        map.set(student.id, 'Atenção clínica na ficha')
      }
    }
    return map
  }, [activeStudents, newStudents])

  const todaySessions = useMemo(
    () =>
      sessions
        .filter((s) => s.sessionDate === todayIso)
        .sort((a, b) => a.startTime.localeCompare(b.startTime)),
    [sessions, todayIso],
  )

  const todayActiveCount = useMemo(
    () => todaySessions.filter((s) => s.status !== 'CANCELED').length,
    [todaySessions],
  )

  const todayCompletedCount = useMemo(
    () => todaySessions.filter((s) => s.status === 'COMPLETED').length,
    [todaySessions],
  )

  const todayProgressPercent =
    todayActiveCount === 0 ? 0 : Math.round((todayCompletedCount * 100) / todayActiveCount)

  const nextSession = useMemo(() => {
    const scheduledToday = todaySessions.find((s) => s.status === 'SCHEDULED')
    if (scheduledToday) return scheduledToday
    return (
      sessions
        .filter((s) => s.status === 'SCHEDULED' && s.sessionDate > todayIso)
        .sort((a, b) => {
          const byDate = a.sessionDate.localeCompare(b.sessionDate)
          return byDate !== 0 ? byDate : a.startTime.localeCompare(b.startTime)
        })[0] ?? null
    )
  }, [todaySessions, sessions, todayIso])

  const upcomingWeekSessions = useMemo(
    () =>
      sessions
        .filter((s) => s.status === 'SCHEDULED' && s.sessionDate > todayIso)
        .sort((a, b) => {
          const byDate = a.sessionDate.localeCompare(b.sessionDate)
          return byDate !== 0 ? byDate : a.startTime.localeCompare(b.startTime)
        })
        .slice(0, 3),
    [sessions, todayIso],
  )

  const weekStats = useMemo(() => {
    let completed = 0
    let missed = 0
    const countByDate = new Map<string, number>()

    for (const s of sessions) {
      if (s.status === 'CANCELED') continue
      countByDate.set(s.sessionDate, (countByDate.get(s.sessionDate) ?? 0) + 1)
      if (s.status === 'COMPLETED') completed++
      else if (s.status === 'MISSED') missed++
    }

    const denom = completed + missed
    const rate = denom === 0 ? 0 : Math.round((completed * 100) / denom)
    const maxCount = Math.max(1, ...Array.from(countByDate.values()))
    const bars = weekDays.map((day) => {
      const count = countByDate.get(day.iso) ?? 0
      const heightPercent = count === 0 ? 16 : Math.max(28, Math.round((count / maxCount) * 100))
      return {
        ...day,
        count,
        isToday: day.iso === todayIso,
        heightPercent,
      }
    })

    return { completed, missed, rate, bars }
  }, [sessions, weekDays, todayIso])

  const overduePayments = useMemo(
    () => (billing ? billing.payments.filter((p) => p.overdue) : []),
    [billing],
  )

  const billingProgressPercent = useMemo(() => {
    if (!billing || billing.expectedAmountCents <= 0) return 0
    return Math.min(
      100,
      Math.round((billing.receivedAmountCents * 100) / billing.expectedAmountCents),
    )
  }, [billing])

  const activeWithoutSessions = useMemo(() => {
    const scheduledStudentIds = new Set(
      sessions
        .filter((s) => s.status === 'SCHEDULED' || s.status === 'COMPLETED')
        .map((s) => s.studentId),
    )
    return activeStudents.filter((student) => !scheduledStudentIds.has(student.id))
  }, [activeStudents, sessions])

  async function handleUpdateAttendance(
    session: TrainingSessionItem,
    nextStatus: TrainingSessionStatus,
  ) {
    if (session.status === nextStatus) return
    setBusySessionId(session.id)
    setErrorMessage(null)
    try {
      const updated = await updateSessionAttendance(session.id, { status: nextStatus })
      setSessions((prev) => prev.map((s) => (s.id === session.id ? updated : s)))
      showFeedback(
        `${updated.studentFullName}: ${TRAINING_SESSION_STATUS_LABELS[updated.status]}.`,
      )
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Não foi possível atualizar a presença.',
      )
    } finally {
      setBusySessionId(null)
    }
  }

  async function handleActivateStudent(student: StudentListItem) {
    setBusyStudentId(student.id)
    setErrorMessage(null)
    try {
      await updateStudentStatus(student.id, 'ACTIVE')
      setNewStudents((prev) => prev.filter((item) => item.id !== student.id))
      setActiveStudents((prev) => [{ ...student, status: 'ACTIVE' }, ...prev])
      setSummary((prev) =>
        prev
          ? {
              ...prev,
              newCount: Math.max(0, prev.newCount - 1),
              activeCount: prev.activeCount + 1,
            }
          : prev,
      )
      showFeedback(`${student.fullName} ativado com sucesso.`)
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Não foi possível ativar o aluno.',
      )
    } finally {
      setBusyStudentId(null)
    }
  }

  async function handleMarkPaymentPaid(payment: PaymentItem) {
    setBusyPaymentId(payment.id)
    setErrorMessage(null)
    try {
      await markPaymentPaid(payment.id, { paymentMethod: 'PIX' })
      showFeedback(`Pagamento de ${payment.studentFullName} registrado via PIX.`)
      setReloadCount((c) => c + 1)
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Não foi possível dar baixa no pagamento.',
      )
    } finally {
      setBusyPaymentId(null)
    }
  }

  const titleMuted = loading
    ? 'Carregando agenda...'
    : todayActiveCount === 0
      ? 'Agenda livre hoje.'
      : todayActiveCount === 1
        ? '1 treino confirmado.'
        : `${todayActiveCount} treinos confirmados.`

  const hasAnyPending =
    newStudents.length > 0 ||
    (!isInstructor && (overduePayments.length > 0 || activeWithoutSessions.length > 0))

  const noSessionsIndex = !isInstructor && overduePayments.length > 0 ? '03' : '02'

  return (
    <AppShell
      breadcrumb="Painel › Visão geral"
      title="Hoje no estúdio."
      titleMuted={titleMuted}
      metaBadge={dateBadge}
      headerActions={
        <>
          <form onSubmit={handleQuickSearchSubmit} className="relative hidden md:flex">
            <Search
              aria-hidden="true"
              className="pointer-events-none absolute left-3 top-2.5 h-3.5 w-3.5 text-mk-muted dark:text-mk-dark-muted"
            />
            <input
              type="search"
              aria-label="Buscar aluno"
              value={quickSearch}
              onChange={(e) => setQuickSearch(e.target.value)}
              placeholder="Buscar aluno..."
              className="h-9 w-48 rounded-lg border border-mk-input bg-white pl-8 pr-3 text-xs text-mk-ink placeholder:text-mk-muted/70 focus:border-mk-ink focus:outline-none dark:border-mk-dark-rule dark:bg-mk-dark-elevated dark:text-mk-ivory dark:placeholder:text-mk-dark-muted/70 dark:focus:border-mk-gold"
            />
          </form>

          {isInstructor ? (
            <Link
              to="/agenda"
              className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-mk-ink px-3.5 text-xs font-medium text-white transition hover:bg-mk-ink/90 dark:bg-mk-ivory dark:text-mk-ink dark:hover:bg-white"
            >
              <Calendar className="h-3.5 w-3.5 text-mk-gold" aria-hidden="true" />
              <span>Ver agenda</span>
            </Link>
          ) : (
            <Link
              to="/agenda?new=1"
              className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-mk-ink px-3.5 text-xs font-medium text-white transition hover:bg-mk-ink/90 dark:bg-mk-ivory dark:text-mk-ink dark:hover:bg-white"
            >
              <Plus className="h-3.5 w-3.5 text-mk-gold" aria-hidden="true" />
              <span>Nova sessão</span>
            </Link>
          )}
        </>
      }
    >
      <div className="space-y-4">
        {errorMessage && (
          <div
            role="alert"
            className="flex items-center justify-between gap-3 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-800 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-200"
          >
            <span>{errorMessage}</span>
            <button
              type="button"
              onClick={() => setErrorMessage(null)}
              aria-label="Fechar alerta"
              className="shrink-0 opacity-70 hover:opacity-100"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        )}

        {feedbackMessage && (
          <div
            role="status"
            aria-live="polite"
            className="fixed inset-x-4 bottom-20 z-50 mx-auto flex max-w-sm items-center gap-2.5 rounded-lg border border-mk-rule bg-mk-ink px-4 py-3 text-white lg:bottom-6 dark:border-mk-dark-rule dark:bg-mk-dark-elevated"
          >
            <CheckCircle2 className="h-4 w-4 shrink-0 text-mk-gold" aria-hidden="true" />
            <span className="text-xs font-medium">{feedbackMessage}</span>
          </div>
        )}

        {loading ? (
          <div className="flex flex-col items-center justify-center rounded-xl border border-mk-rule bg-white py-20 text-mk-muted dark:border-mk-dark-rule dark:bg-mk-dark-surface dark:text-mk-dark-muted">
            <Loader2 className="h-5 w-5 animate-spin text-mk-gold" aria-hidden="true" />
            <p className="mt-2.5 text-sm">Carregando visão geral do estúdio...</p>
          </div>
        ) : (
          <>
            {/* Row 1 — Bento Grid 12 cols */}
            <section className="grid gap-4 lg:grid-cols-12">
              {/* Card 1: Próximo treino */}
              <article className="flex flex-col justify-between rounded-xl border border-mk-rule border-t-2 border-t-mk-gold bg-white p-5 lg:col-span-5 lg:border-t lg:border-t-mk-rule dark:border-mk-dark-rule dark:bg-mk-dark-surface">
                {nextSession ? (
                  <>
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-xs text-mk-muted dark:text-mk-dark-muted">
                          {formatTimeShort(nextSession.startTime)} –{' '}
                          {formatTimeShort(nextSession.endTime)}
                        </span>
                        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-mk-ink dark:text-mk-ivory">
                          <span
                            className="h-1.5 w-1.5 rounded-full bg-mk-gold"
                            aria-hidden="true"
                          />
                          {nextSession.sessionDate === todayIso
                            ? 'Hoje'
                            : formatShortDayMonth(nextSession.sessionDate)}
                        </span>
                      </div>

                      <p className="mt-3 font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-mk-muted dark:text-mk-dark-muted">
                        Próximo treino
                      </p>
                      <h2 className="mt-1 font-display text-xl font-medium text-mk-ink dark:text-mk-ivory">
                        {nextSession.studentFullName}
                      </h2>
                      {nextSession.instructorName && (
                        <p className="mt-0.5 text-xs text-mk-muted dark:text-mk-dark-muted">
                          Instrutor: {nextSession.instructorName}
                        </p>
                      )}

                      {healthAlertsByStudentId.has(nextSession.studentId) && (
                        <p className="mt-2 inline-flex items-center gap-1.5 text-xs font-medium text-mk-amber dark:text-amber-300">
                          <span
                            className="h-1.5 w-1.5 shrink-0 rounded-full bg-mk-amber"
                            aria-hidden="true"
                          />
                          <span>Alerta: {healthAlertsByStudentId.get(nextSession.studentId)}</span>
                        </p>
                      )}
                    </div>

                    <div className="mt-5 space-y-3">
                      <div>
                        <div className="mb-1.5 flex items-center justify-between text-[11px]">
                          <span className="text-mk-muted dark:text-mk-dark-muted">
                            Progresso do dia
                          </span>
                          <span className="font-mono text-mk-ink dark:text-mk-ivory">
                            {todayCompletedCount}/{todayActiveCount} concluídos hoje
                          </span>
                        </div>
                        <div className="h-[3px] w-full overflow-hidden rounded-full bg-mk-surface dark:bg-mk-dark-rule">
                          <div
                            className="h-full rounded-full bg-mk-gold transition-all"
                            style={{ width: `${todayProgressPercent}%` }}
                          />
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 pt-1">
                        <button
                          type="button"
                          disabled={busySessionId === nextSession.id}
                          onClick={() => void handleUpdateAttendance(nextSession, 'COMPLETED')}
                          className="inline-flex h-9 flex-1 items-center justify-center gap-1.5 rounded-lg bg-mk-ink px-3.5 text-xs font-medium text-white transition hover:bg-mk-ink/90 disabled:opacity-50 dark:bg-mk-ivory dark:text-mk-ink dark:hover:bg-white"
                        >
                          <Check className="h-3.5 w-3.5 text-mk-gold" aria-hidden="true" />
                          <span>Marcar presença</span>
                        </button>

                        <Link
                          to={`/alunos/${nextSession.studentId}`}
                          className="inline-flex h-9 items-center justify-center rounded-lg border border-mk-input bg-white px-3.5 text-xs font-medium text-mk-ink transition hover:bg-mk-surface dark:border-mk-dark-rule dark:bg-mk-dark-elevated dark:text-mk-ivory dark:hover:border-white/25"
                        >
                          Abrir ficha
                        </Link>
                      </div>
                    </div>
                  </>
                ) : (
                  <div className="flex h-full flex-col justify-between">
                    <div>
                      <p className="font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-mk-muted dark:text-mk-dark-muted">
                        Próximo treino
                      </p>
                      <h2 className="mt-2 font-display text-lg font-medium text-mk-ink dark:text-mk-ivory">
                        Nenhum treino agendado
                      </h2>
                      <p className="mt-1 text-xs text-mk-muted dark:text-mk-dark-muted">
                        {todayCompletedCount > 0
                          ? `${todayCompletedCount} ${todayCompletedCount === 1 ? 'treino concluído' : 'treinos concluídos'} hoje.`
                          : 'Não há sessões pendentes nesta semana.'}
                      </p>
                    </div>
                    <div className="mt-5">
                      <Link
                        to={isInstructor ? '/agenda' : '/agenda?new=1'}
                        className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-mk-input bg-white px-3.5 text-xs font-medium text-mk-ink transition hover:bg-mk-surface dark:border-mk-dark-rule dark:bg-mk-dark-elevated dark:text-mk-ivory"
                      >
                        <Calendar className="h-3.5 w-3.5 text-mk-gold" aria-hidden="true" />
                        <span>{isInstructor ? 'Abrir agenda' : 'Agendar sessão'}</span>
                      </Link>
                    </div>
                  </div>
                )}
              </article>

              {/* Card 2: Frequência semanal */}
              <article
                className={`flex flex-col justify-between rounded-xl border border-mk-rule bg-white p-5 dark:border-mk-dark-rule dark:bg-mk-dark-surface ${
                  isInstructor ? 'lg:col-span-7' : 'lg:col-span-4'
                }`}
              >
                <div>
                  <p className="font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-mk-muted dark:text-mk-dark-muted">
                    Frequência semanal
                  </p>
                  <div className="mt-1.5 flex items-baseline gap-2">
                    <span className="font-mono text-3xl font-medium tracking-tight text-mk-ink dark:text-mk-ivory">
                      {weekStats.rate}%
                    </span>
                    {summary && (
                      <span className="text-xs text-mk-muted dark:text-mk-dark-muted">
                        {summary.activeCount} ativos
                      </span>
                    )}
                  </div>
                </div>

                <div
                  aria-label="Distribuição de treinos na semana"
                  className="mt-5 flex h-20 items-end justify-between gap-2 px-1"
                >
                  {weekStats.bars.map((bar) => (
                    <div key={bar.iso} className="flex flex-1 flex-col items-center gap-1.5">
                      <div className="flex h-14 w-full items-end justify-center">
                        <div
                          title={`${bar.label}: ${bar.count} ${bar.count === 1 ? 'sessão' : 'sessões'}`}
                          style={{ height: `${bar.heightPercent}%` }}
                          className={`w-2 rounded-full transition-all ${
                            bar.isToday
                              ? 'bg-mk-gold'
                              : bar.count > 0
                                ? 'bg-mk-ink dark:bg-mk-ivory'
                                : 'bg-mk-rule dark:bg-mk-dark-rule'
                          }`}
                        />
                      </div>
                      <span
                        className={`font-mono text-[10px] ${
                          bar.isToday
                            ? 'font-semibold text-mk-ink dark:text-mk-gold'
                            : 'text-mk-muted dark:text-mk-dark-muted'
                        }`}
                      >
                        {bar.label}
                      </span>
                    </div>
                  ))}
                </div>

                <p className="mt-4 border-t border-mk-rule pt-3 font-mono text-[11px] text-mk-muted dark:border-mk-dark-rule dark:text-mk-dark-muted">
                  {weekStats.completed} presenças · {weekStats.missed} faltas
                </p>
              </article>

              {/* Card 3: Receita mensal (ADMIN apenas) */}
              {!isInstructor && (
                <article className="flex flex-col justify-between rounded-xl border border-mk-rule bg-white p-5 lg:col-span-3 dark:border-mk-dark-rule dark:bg-mk-dark-surface">
                  <div>
                    <p className="font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-mk-muted dark:text-mk-dark-muted">
                      Receita · {monthLabel}
                    </p>
                    <p className="mt-1.5 font-mono text-2xl font-medium tracking-tight text-mk-ink dark:text-mk-ivory">
                      {formatCurrencyBRL(billing?.receivedAmountCents ?? 0)}
                    </p>
                    <p className="mt-0.5 text-xs text-mk-muted dark:text-mk-dark-muted">
                      de {formatCurrencyBRL(billing?.expectedAmountCents ?? 0)} previstos
                    </p>
                  </div>

                  <div className="mt-5">
                    <div className="mb-1.5 flex items-center justify-between text-[11px]">
                      <span className="text-mk-muted dark:text-mk-dark-muted">Realizado</span>
                      <span className="font-mono text-mk-ink dark:text-mk-ivory">
                        {billingProgressPercent}%
                      </span>
                    </div>
                    <div className="h-[3px] w-full overflow-hidden rounded-full bg-mk-surface dark:bg-mk-dark-rule">
                      <div
                        className="h-full rounded-full bg-mk-emerald transition-all"
                        style={{ width: `${billingProgressPercent}%` }}
                      />
                    </div>
                  </div>

                  <div className="mt-4 flex items-center justify-between gap-2 border-t border-mk-rule pt-3 dark:border-mk-dark-rule">
                    {overduePayments.length > 0 ? (
                      <>
                        <span className="inline-flex min-w-0 items-center gap-1.5 truncate text-[11px] font-medium text-mk-crimson dark:text-rose-300">
                          <span
                            className="h-1.5 w-1.5 shrink-0 rounded-full bg-mk-crimson"
                            aria-hidden="true"
                          />
                          <span className="truncate">
                            {overduePayments.length} em atraso ·{' '}
                            <span className="font-mono">
                              {formatCurrencyBRL(billing?.overdueAmountCents ?? 0)}
                            </span>
                          </span>
                        </span>
                        <Link
                          to="/financeiro"
                          className="shrink-0 text-xs font-medium text-mk-ink hover:underline dark:text-mk-ivory"
                        >
                          Cobrar →
                        </Link>
                      </>
                    ) : (
                      <>
                        <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-mk-emerald dark:text-emerald-300">
                          <span
                            className="h-1.5 w-1.5 shrink-0 rounded-full bg-mk-emerald"
                            aria-hidden="true"
                          />
                          Em dia no mês
                        </span>
                        <Link
                          to="/financeiro"
                          className="shrink-0 text-xs font-medium text-mk-ink hover:underline dark:text-mk-ivory"
                        >
                          Ver →
                        </Link>
                      </>
                    )}
                  </div>
                </article>
              )}
            </section>

            {/* Row 2 — Agenda de hoje + Pendências */}
            <section className="grid gap-4 lg:grid-cols-12">
              {/* Card 4: Agenda de hoje */}
              <article className="rounded-xl border border-mk-rule bg-white p-5 lg:col-span-7 dark:border-mk-dark-rule dark:bg-mk-dark-surface">
                <div className="flex items-center justify-between gap-2 pb-3">
                  <h2 className="font-display text-base font-medium text-mk-ink dark:text-mk-ivory">
                    Agenda de hoje
                  </h2>
                  <Link
                    to="/agenda"
                    className="inline-flex items-center gap-1 text-xs font-medium text-mk-muted transition hover:text-mk-ink dark:text-mk-dark-muted dark:hover:text-mk-ivory"
                  >
                    <span>Ver semana</span>
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                </div>

                {todaySessions.length > 0 ? (
                  <ul className="divide-y divide-mk-rule border-t border-mk-rule dark:divide-mk-dark-rule dark:border-mk-dark-rule">
                    {todaySessions.map((session) => {
                      const alertText = healthAlertsByStudentId.get(session.studentId)
                      const busy = busySessionId === session.id

                      return (
                        <li
                          key={session.id}
                          className="flex flex-col justify-between gap-2.5 py-3.5 sm:flex-row sm:items-center"
                        >
                          <div className="flex min-w-0 items-start gap-3">
                            <span className="w-12 shrink-0 pt-0.5 font-mono text-xs text-mk-muted dark:text-mk-dark-muted">
                              {formatTimeShort(session.startTime)}
                            </span>
                            <div className="min-w-0">
                              <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                                <Link
                                  to={`/alunos/${session.studentId}`}
                                  className="truncate text-sm font-medium text-mk-ink hover:underline dark:text-mk-ivory"
                                >
                                  {session.studentFullName}
                                </Link>
                                {session.instructorName && (
                                  <span className="text-xs text-mk-muted dark:text-mk-dark-muted">
                                    · {session.instructorName}
                                  </span>
                                )}
                              </div>
                              {alertText && (
                                <p className="mt-0.5 inline-flex items-center gap-1.5 text-[11px] font-medium text-mk-amber dark:text-amber-300">
                                  <span
                                    className="h-1.5 w-1.5 shrink-0 rounded-full bg-mk-amber"
                                    aria-hidden="true"
                                  />
                                  {alertText}
                                </p>
                              )}
                            </div>
                          </div>

                          <div className="flex shrink-0 flex-wrap items-center gap-1.5 pl-15 sm:pl-0">
                            {session.status === 'SCHEDULED' ? (
                              <>
                                <button
                                  type="button"
                                  disabled={busy}
                                  aria-label={`Marcar presença de ${session.studentFullName}`}
                                  onClick={() => void handleUpdateAttendance(session, 'COMPLETED')}
                                  className="inline-flex h-8 items-center gap-1 rounded-lg border border-mk-input bg-white px-2.5 text-xs font-medium text-mk-ink transition hover:bg-mk-surface disabled:opacity-40 dark:border-mk-dark-rule dark:bg-mk-dark-elevated dark:text-mk-ivory"
                                >
                                  <UserCheck className="h-3 w-3 text-mk-emerald" aria-hidden="true" />
                                  <span>Presente</span>
                                </button>
                                <button
                                  type="button"
                                  disabled={busy}
                                  aria-label={`Marcar falta de ${session.studentFullName}`}
                                  onClick={() => void handleUpdateAttendance(session, 'MISSED')}
                                  className="inline-flex h-8 items-center rounded-lg border border-mk-rule bg-white px-2.5 text-xs font-medium text-mk-muted transition hover:border-rose-200 hover:text-mk-crimson disabled:opacity-40 dark:border-mk-dark-rule dark:bg-mk-dark-elevated dark:text-mk-dark-muted dark:hover:text-rose-300"
                                >
                                  Falta
                                </button>
                              </>
                            ) : (
                              <span className="inline-flex items-center gap-1.5 px-2 text-xs font-medium text-mk-ink dark:text-mk-ivory">
                                <span
                                  className={`h-1.5 w-1.5 rounded-full ${SESSION_DOT_CLASS[session.status]}`}
                                  aria-hidden="true"
                                />
                                {session.status === 'COMPLETED'
                                  ? 'Concluída'
                                  : TRAINING_SESSION_STATUS_LABELS[session.status]}
                              </span>
                            )}

                            <Link
                              to={`/alunos/${session.studentId}?tab=training&newNote=1&sessionDate=${session.sessionDate}`}
                              aria-label={`Registrar nota de treino para ${session.studentFullName}`}
                              className="inline-flex h-8 items-center gap-1 rounded-lg border border-mk-rule bg-white px-2.5 text-xs font-medium text-mk-muted transition hover:border-mk-ink/30 hover:text-mk-ink dark:border-mk-dark-rule dark:bg-mk-dark-elevated dark:text-mk-dark-muted dark:hover:text-mk-ivory"
                            >
                              <NotebookPen className="h-3 w-3" aria-hidden="true" />
                              <span>Nota</span>
                            </Link>

                            <a
                              href={buildWhatsAppUrl(
                                session.studentPhone,
                                `Olá ${session.studentFullName.split(' ')[0]}, confirmando seu treino hoje às ${formatTimeShort(session.startTime)} no MK STUDIO!`,
                              )}
                              target="_blank"
                              rel="noreferrer"
                              aria-label={`Enviar WhatsApp para ${session.studentFullName}`}
                              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-mk-rule bg-white text-mk-emerald transition hover:border-emerald-300 dark:border-mk-dark-rule dark:bg-mk-dark-elevated"
                            >
                              <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
                            </a>
                          </div>
                        </li>
                      )
                    })}
                  </ul>
                ) : (
                  <div className="border-t border-mk-rule pt-4 dark:border-mk-dark-rule">
                    <p className="text-sm text-mk-muted dark:text-mk-dark-muted">
                      Nenhuma sessão agendada para hoje.
                    </p>
                    {upcomingWeekSessions.length > 0 && (
                      <div className="mt-4">
                        <p className="mb-2 font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-mk-muted dark:text-mk-dark-muted">
                          Próximas da semana
                        </p>
                        <ul className="divide-y divide-mk-rule rounded-lg border border-mk-rule dark:divide-mk-dark-rule dark:border-mk-dark-rule">
                          {upcomingWeekSessions.map((session) => (
                            <li
                              key={session.id}
                              className="flex items-center justify-between gap-2 px-3 py-2.5 text-xs"
                            >
                              <div className="flex items-center gap-2.5">
                                <span className="font-mono text-mk-muted dark:text-mk-dark-muted">
                                  {formatShortDayMonth(session.sessionDate)} ·{' '}
                                  {formatTimeShort(session.startTime)}
                                </span>
                                <Link
                                  to={`/alunos/${session.studentId}`}
                                  className="font-medium text-mk-ink hover:underline dark:text-mk-ivory"
                                >
                                  {session.studentFullName}
                                </Link>
                              </div>
                              <ArrowRight
                                className="h-3.5 w-3.5 text-mk-muted dark:text-mk-dark-muted"
                                aria-hidden="true"
                              />
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                    {!isInstructor && (
                      <Link
                        to="/agenda?new=1"
                        className="mt-4 inline-flex h-9 items-center gap-1.5 rounded-lg border border-mk-input bg-white px-3.5 text-xs font-medium text-mk-ink transition hover:bg-mk-surface dark:border-mk-dark-rule dark:bg-mk-dark-elevated dark:text-mk-ivory"
                      >
                        <Plus className="h-3.5 w-3.5 text-mk-gold" aria-hidden="true" />
                        <span>Agendar sessão</span>
                      </Link>
                    )}
                  </div>
                )}
              </article>

              {/* Card 5: Pendências do estúdio */}
              <article className="rounded-xl border border-mk-rule bg-white p-5 lg:col-span-5 dark:border-mk-dark-rule dark:bg-mk-dark-surface">
                <h2 className="pb-3 font-display text-base font-medium text-mk-ink dark:text-mk-ivory">
                  Pendências do estúdio
                </h2>

                {!hasAnyPending ? (
                  <div className="border-t border-mk-rule pt-4 dark:border-mk-dark-rule">
                    <p className="inline-flex items-center gap-2 text-sm text-mk-muted dark:text-mk-dark-muted">
                      <span
                        className="h-2 w-2 rounded-full bg-mk-emerald"
                        aria-hidden="true"
                      />
                      Nenhuma pendência no momento.
                    </p>
                  </div>
                ) : (
                  <div className="divide-y divide-mk-rule border-t border-mk-rule dark:divide-mk-dark-rule dark:border-mk-dark-rule">
                    {/* 01 Novas anamneses */}
                    {newStudents.length > 0 && (
                      <div className="py-4 first:pt-3">
                        <div className="mb-3 flex items-center gap-2 text-xs">
                          <span className="font-mono text-mk-muted dark:text-mk-dark-muted">
                            01
                          </span>
                          <span className="font-medium text-mk-ink dark:text-mk-ivory">
                            Novas anamneses ({summary?.newCount ?? newStudents.length})
                          </span>
                        </div>
                        <ul className="space-y-2.5">
                          {newStudents.slice(0, 3).map((student) => (
                            <li
                              key={student.id}
                              className="flex items-center justify-between gap-2"
                            >
                              <div className="min-w-0">
                                <p className="truncate text-sm font-medium text-mk-ink dark:text-mk-ivory">
                                  {student.fullName}
                                </p>
                                <p className="truncate text-xs text-mk-muted dark:text-mk-dark-muted">
                                  {student.primaryGoal
                                    ? student.primaryGoal === 'OTHER' && student.primaryGoalOther
                                      ? student.primaryGoalOther
                                      : PRIMARY_GOAL_LABELS[student.primaryGoal]
                                    : 'Anamnese preenchida'}
                                  {student.intendedWeeklyFrequency
                                    ? ` · ${student.intendedWeeklyFrequency}x/sem`
                                    : ''}
                                  {student.hasHealthAlerts && (
                                    <span className="ml-1.5 text-mk-amber dark:text-amber-300">
                                      · Alerta clínico
                                    </span>
                                  )}
                                </p>
                              </div>
                              <div className="flex shrink-0 items-center gap-2">
                                <Link
                                  to={`/alunos/${student.id}`}
                                  className="text-xs font-medium text-mk-muted hover:text-mk-ink dark:text-mk-dark-muted dark:hover:text-mk-ivory"
                                >
                                  Ver ficha
                                </Link>
                                {!isInstructor && (
                                  <button
                                    type="button"
                                    disabled={busyStudentId === student.id}
                                    aria-label={`Ativar ${student.fullName}`}
                                    onClick={() => void handleActivateStudent(student)}
                                    className="inline-flex h-7 items-center rounded-lg bg-mk-ink px-2.5 text-xs font-medium text-white transition hover:bg-mk-ink/90 disabled:opacity-50 dark:bg-mk-ivory dark:text-mk-ink"
                                  >
                                    Ativar
                                  </button>
                                )}
                              </div>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {/* 02 Mensalidades em atraso (ADMIN) */}
                    {!isInstructor && overduePayments.length > 0 && (
                      <div className="py-4">
                        <div className="mb-3 flex items-center gap-2 text-xs">
                          <span className="font-mono text-mk-muted dark:text-mk-dark-muted">
                            {newStudents.length > 0 ? '02' : '01'}
                          </span>
                          <span className="font-medium text-mk-ink dark:text-mk-ivory">
                            Mensalidades em atraso ({overduePayments.length})
                          </span>
                        </div>
                        <ul className="space-y-2.5">
                          {overduePayments.slice(0, 3).map((payment) => (
                            <li
                              key={payment.id}
                              className="flex items-center justify-between gap-2"
                            >
                              <div className="min-w-0">
                                <p className="truncate text-sm font-medium text-mk-ink dark:text-mk-ivory">
                                  {payment.studentFullName}
                                </p>
                                <p className="font-mono text-[11px] text-mk-crimson dark:text-rose-300">
                                  {formatCurrencyBRL(payment.amountCents)} · venc.{' '}
                                  {formatDateBR(payment.dueDate)}
                                </p>
                              </div>
                              <div className="flex shrink-0 items-center gap-1.5">
                                <button
                                  type="button"
                                  disabled={busyPaymentId === payment.id}
                                  aria-label={`Dar baixa na cobrança de ${payment.studentFullName}`}
                                  onClick={() => void handleMarkPaymentPaid(payment)}
                                  className="inline-flex h-7 items-center rounded-lg border border-mk-input bg-white px-2.5 text-xs font-medium text-mk-ink transition hover:bg-mk-surface disabled:opacity-50 dark:border-mk-dark-rule dark:bg-mk-dark-elevated dark:text-mk-ivory"
                                >
                                  Dar baixa
                                </button>
                                <a
                                  href={buildWhatsAppUrl(
                                    payment.studentPhone,
                                    `Olá ${payment.studentFullName.split(' ')[0]}, tudo bem? Passando para lembrar da mensalidade (${payment.description}, ${formatCurrencyBRL(payment.amountCents)}) com vencimento em ${formatDateBR(payment.dueDate)}. Qualquer dúvida estamos à disposição!`,
                                  )}
                                  target="_blank"
                                  rel="noreferrer"
                                  aria-label={`Cobrar ${payment.studentFullName} no WhatsApp`}
                                  className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-mk-rule bg-white text-mk-emerald dark:border-mk-dark-rule dark:bg-mk-dark-elevated"
                                >
                                  <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
                                </a>
                              </div>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {/* 03 Ativos sem treino na semana (ADMIN) */}
                    {!isInstructor && activeWithoutSessions.length > 0 && (
                      <div className="py-4 last:pb-0">
                        <div className="mb-3 flex items-center gap-2 text-xs">
                          <span className="font-mono text-mk-muted dark:text-mk-dark-muted">
                            {newStudents.length > 0 ? noSessionsIndex : '01'}
                          </span>
                          <span className="font-medium text-mk-ink dark:text-mk-ivory">
                            Ativos sem treino na semana ({activeWithoutSessions.length})
                          </span>
                        </div>
                        <div className="flex flex-wrap gap-2">
                          {activeWithoutSessions.slice(0, 5).map((student) => (
                            <Link
                              key={student.id}
                              to={`/agenda?studentId=${student.id}&new=1`}
                              className="inline-flex items-center gap-1.5 rounded-lg border border-mk-rule bg-mk-surface/50 px-2.5 py-1.5 text-xs text-mk-ink transition hover:border-mk-ink/30 hover:bg-white dark:border-mk-dark-rule dark:bg-mk-dark-elevated dark:text-mk-ivory"
                            >
                              <span>{student.fullName}</span>
                              <span className="font-medium text-mk-gold-text dark:text-mk-gold">
                                + Agendar
                              </span>
                            </Link>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </article>
            </section>

            {/* Reavaliações físicas pendentes (60/90 dias) */}
            {reassessmentsDue.length > 0 && (() => {
              const filteredDue =
                reassessmentFilter === '90'
                  ? reassessmentsDue.filter((item) => item.overdue90Days)
                  : reassessmentsDue
              const overdue90Count = reassessmentsDue.filter((item) => item.overdue90Days).length
              return (
                <section
                  aria-label="Reavaliações físicas pendentes"
                  className="rounded-xl border border-mk-rule bg-white p-5 dark:border-mk-dark-rule dark:bg-mk-dark-surface"
                >
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <h2 className="font-display text-base font-medium text-mk-ink dark:text-mk-ivory">
                        Reavaliações físicas pendentes
                      </h2>
                      <p className="mt-0.5 text-xs text-mk-muted dark:text-mk-dark-muted">
                        Alunos ativos sem nova avaliação há 60 dias ou mais.
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5" role="group" aria-label="Filtrar reavaliações pendentes">
                      <button
                        type="button"
                        aria-pressed={reassessmentFilter === '60'}
                        onClick={() => setReassessmentFilter('60')}
                        className={`rounded-full border px-2.5 py-1 font-mono text-xs transition ${
                          reassessmentFilter === '60'
                            ? 'border-mk-ink bg-mk-ink text-white dark:border-mk-gold dark:bg-mk-gold/15 dark:text-mk-gold'
                            : 'border-mk-rule bg-mk-surface/60 text-mk-muted hover:text-mk-ink dark:border-mk-dark-rule dark:bg-mk-dark-elevated dark:text-mk-dark-muted'
                        }`}
                      >
                        60+ dias ({reassessmentsDue.length})
                      </button>
                      <button
                        type="button"
                        aria-pressed={reassessmentFilter === '90'}
                        onClick={() => setReassessmentFilter('90')}
                        className={`rounded-full border px-2.5 py-1 font-mono text-xs transition ${
                          reassessmentFilter === '90'
                            ? 'border-rose-700 bg-rose-700 text-white dark:border-rose-500 dark:bg-rose-950/60 dark:text-rose-200'
                            : 'border-mk-rule bg-mk-surface/60 text-mk-muted hover:text-mk-ink dark:border-mk-dark-rule dark:bg-mk-dark-elevated dark:text-mk-dark-muted'
                        }`}
                      >
                        90+ dias ({overdue90Count})
                      </button>
                    </div>
                  </div>

                  {filteredDue.length === 0 ? (
                    <p className="mt-4 text-xs text-mk-muted dark:text-mk-dark-muted">
                      Nenhum aluno ativo com mais de 90 dias sem reavaliação.
                    </p>
                  ) : (
                    <ul className="mt-4 divide-y divide-mk-rule dark:divide-mk-dark-rule">
                      {filteredDue.slice(0, 6).map((item) => (
                        <li
                          key={item.studentId}
                          className="flex flex-col gap-2 py-3 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between"
                        >
                          <div className="min-w-0">
                            <p className="truncate text-sm font-medium text-mk-ink dark:text-mk-ivory">
                              {item.fullName}
                            </p>
                            <p className="text-xs text-mk-muted dark:text-mk-dark-muted">
                              Última avaliação em {formatDateBR(item.lastAssessmentAt)}
                            </p>
                          </div>
                          <div className="flex shrink-0 items-center gap-2">
                            <span
                              className={`inline-flex items-center rounded-md border px-2 py-0.5 font-mono text-xs font-medium ${
                                item.overdue90Days
                                  ? 'border-rose-200 bg-rose-50 text-rose-800 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-200'
                                  : 'border-amber-200 bg-amber-50 text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-200'
                              }`}
                            >
                              {item.daysSinceLastAssessment} dias
                            </span>
                            <Link
                              to={
                                isInstructor
                                  ? `/alunos/${item.studentId}?tab=assessment`
                                  : `/alunos/${item.studentId}?tab=assessment&newReassessment=1`
                              }
                              className="inline-flex h-8 items-center rounded-lg border border-mk-input bg-white px-2.5 text-xs font-medium text-mk-ink transition hover:bg-mk-surface dark:border-mk-dark-rule dark:bg-mk-dark-elevated dark:text-mk-ivory"
                            >
                              {isInstructor ? 'Ver ficha' : 'Reavaliar'}
                            </Link>
                          </div>
                        </li>
                      ))}
                    </ul>
                  )}
                </section>
              )
            })()}

            {/* Risco de evasão (14+/30+ dias sem presença) */}
            {churnRisk.length > 0 && (() => {
              const filteredRisk =
                churnFilter === '30'
                  ? churnRisk.filter((c) => c.daysWithoutAttendance >= 30)
                  : churnRisk
              return (
                <section
                  aria-label="Risco de evasão"
                  className="rounded-xl border border-mk-rule bg-white p-5 dark:border-mk-dark-rule dark:bg-mk-dark-surface"
                >
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <h2 className="font-display text-base font-medium text-mk-ink dark:text-mk-ivory">
                        Risco de evasão
                      </h2>
                      <p className="mt-0.5 text-xs text-mk-muted dark:text-mk-dark-muted">
                        Alunos ativos sem presença registrada há {churnFilter}+ dias.
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5">
                      {(['14', '30'] as const).map((days) => (
                        <button
                          key={days}
                          type="button"
                          aria-pressed={churnFilter === days}
                          onClick={() => setChurnFilter(days)}
                          className={`rounded-lg border px-2.5 py-1 text-xs font-medium transition ${
                            churnFilter === days
                              ? 'border-mk-ink bg-mk-ink text-white dark:border-mk-gold dark:bg-mk-gold dark:text-mk-ink'
                              : 'border-mk-rule bg-white text-mk-muted hover:text-mk-ink dark:border-mk-dark-rule dark:bg-mk-dark-elevated dark:text-mk-dark-muted'
                          }`}
                        >
                          {days}+ dias
                        </button>
                      ))}
                    </div>
                  </div>

                  {filteredRisk.length === 0 ? (
                    <p className="mt-3 text-xs text-mk-muted dark:text-mk-dark-muted">
                      Nenhum aluno com {churnFilter}+ dias sem presença.
                    </p>
                  ) : (
                    <ul className="mt-3 divide-y divide-mk-rule dark:divide-mk-dark-rule">
                      {filteredRisk.slice(0, 5).map((item) => (
                        <li
                          key={item.studentId}
                          className="flex flex-col gap-2 py-2.5 sm:flex-row sm:items-center sm:justify-between"
                        >
                          <div className="min-w-0">
                            <Link
                              to={`/alunos/${item.studentId}`}
                              className="truncate text-sm font-medium text-mk-ink hover:text-mk-gold-text dark:text-mk-ivory dark:hover:text-mk-gold"
                            >
                              {item.fullName}
                            </Link>
                            <p className="text-xs text-mk-muted dark:text-mk-dark-muted">
                              {item.lastCompletedSessionDate
                                ? `Última presença: ${formatDateBR(item.lastCompletedSessionDate)}`
                                : 'Sem presença registrada'}
                            </p>
                          </div>
                          <div className="flex shrink-0 items-center gap-2">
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
                </section>
              )
            })()}
          </>
        )}
      </div>
    </AppShell>
  )
}
