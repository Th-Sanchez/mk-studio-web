import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import {
  ArrowLeft,
  Calendar,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  LogOut,
  Plus,
  Trash2,
  UserCheck,
  UserX,
  X,
} from 'lucide-react'
import { ThemeToggle } from '../components/ThemeToggle'
import { ApiError } from '../services/api'
import {
  clearLocalSession,
  getStoredAdminUser,
  isInstructorUser,
  logoutAdmin,
} from '../services/authService'
import {
  TRAINING_SESSION_STATUS_LABELS,
  createTrainingSession,
  deleteTrainingSession,
  listTrainingSessions,
  updateSessionAttendance,
  type TrainingSessionItem,
  type TrainingSessionStatus,
} from '../services/scheduleService'
import { fetchStudents } from '../services/studentService'
import type { StudentListItem } from '../types/anamnesis'
import { formatDateBR } from '../utils/formatters'

function toIsoDate(date: Date): string {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

function getWeekBounds(weekOffset: number): { from: string; to: string } {
  const now = new Date()
  const dayOfWeek = now.getDay()
  const diffToMonday = dayOfWeek === 0 ? -6 : 1 - dayOfWeek
  const monday = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate() + diffToMonday + weekOffset * 7,
  )
  const sunday = new Date(
    monday.getFullYear(),
    monday.getMonth(),
    monday.getDate() + 6,
  )
  return {
    from: toIsoDate(monday),
    to: toIsoDate(sunday),
  }
}

function formatTimeShort(raw: string): string {
  return raw.slice(0, 5)
}

const STATUS_BADGE_CLASSES: Record<TrainingSessionStatus, string> = {
  SCHEDULED: 'bg-mk-alabaster text-black dark:bg-white/10 dark:text-mk-ivory',
  COMPLETED:
    'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300',
  MISSED: 'bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300',
  CANCELED:
    'bg-zinc-200 text-zinc-700 dark:bg-white/10 dark:text-mk-stone-dark',
}

export function SchedulePage() {
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const currentUser = getStoredAdminUser()
  const isInstructor = isInstructorUser(currentUser)

  const studentFilterId = searchParams.get('studentId') || ''
  const [weekOffset, setWeekOffset] = useState(0)
  const weekBounds = useMemo(() => getWeekBounds(weekOffset), [weekOffset])

  const [sessions, setSessions] = useState<TrainingSessionItem[]>([])
  const [students, setStudents] = useState<StudentListItem[]>([])
  const [statusFilter, setStatusFilter] = useState<TrainingSessionStatus | 'ALL'>('ALL')
  const [loading, setLoading] = useState(true)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [feedbackMessage, setFeedbackMessage] = useState<string | null>(null)

  const [showCreateForm, setShowCreateForm] = useState(false)
  const [selectedStudentId, setSelectedStudentId] = useState(studentFilterId)
  const [sessionDate, setSessionDate] = useState(() => toIsoDate(new Date()))
  const [startTime, setStartTime] = useState('08:00')
  const [endTime, setEndTime] = useState('09:00')
  const [notes, setNotes] = useState('')
  const [creating, setCreating] = useState(false)
  const [busySessionId, setBusySessionId] = useState<string | null>(null)
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null)

  useEffect(() => {
    let active = true

    async function loadSchedule() {
      setLoading(true)
      setErrorMessage(null)
      try {
        const list = await listTrainingSessions({
          from: weekBounds.from,
          to: weekBounds.to,
          studentId: studentFilterId || undefined,
        })
        if (active) {
          setSessions(list)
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
            : 'Não foi possível carregar a agenda de sessões.',
        )
      } finally {
        if (active) setLoading(false)
      }
    }

    loadSchedule()
    return () => {
      active = false
    }
  }, [weekBounds.from, weekBounds.to, studentFilterId, navigate])

  useEffect(() => {
    if (isInstructor) return
    let active = true

    fetchStudents({ page: 0, size: 100 })
      .then((res) => {
        if (active) setStudents(res.content)
      })
      .catch(() => {
        // Falha silenciosa apenas para popular seletor se ocorrer fora do fluxo principal
      })

    return () => {
      active = false
    }
  }, [isInstructor])

  const filteredSessions = useMemo(
    () =>
      sessions.filter((item) =>
        statusFilter === 'ALL' ? true : item.status === statusFilter,
      ),
    [sessions, statusFilter],
  )

  const summary = useMemo(() => {
    let scheduled = 0
    let completed = 0
    let missed = 0
    for (const s of sessions) {
      if (s.status === 'SCHEDULED') scheduled++
      else if (s.status === 'COMPLETED') completed++
      else if (s.status === 'MISSED') missed++
    }
    const denom = completed + missed
    const rate = denom === 0 ? 0 : Math.round((completed * 1000) / denom) / 10
    return { scheduled, completed, missed, rate }
  }, [sessions])

  const groupedByDate = useMemo(() => {
    const groups = new Map<string, TrainingSessionItem[]>()
    for (const item of filteredSessions) {
      const existing = groups.get(item.sessionDate)
      if (existing) {
        existing.push(item)
      } else {
        groups.set(item.sessionDate, [item])
      }
    }
    return Array.from(groups.entries())
  }, [filteredSessions])

  async function handleCreateSession(e: FormEvent) {
    e.preventDefault()
    if (!selectedStudentId) {
      setErrorMessage('Selecione o aluno para agendar a sessão.')
      return
    }
    setCreating(true)
    setErrorMessage(null)
    setFeedbackMessage(null)

    try {
      const created = await createTrainingSession({
        studentId: selectedStudentId,
        sessionDate,
        startTime,
        endTime,
        notes: notes.trim() || null,
      })
      if (
        created.sessionDate >= weekBounds.from &&
        created.sessionDate <= weekBounds.to &&
        (!studentFilterId || created.studentId === studentFilterId)
      ) {
        setSessions((prev) =>
          [...prev, created].sort((a, b) => {
            const byDate = a.sessionDate.localeCompare(b.sessionDate)
            return byDate !== 0 ? byDate : a.startTime.localeCompare(b.startTime)
          }),
        )
      }
      setNotes('')
      setShowCreateForm(false)
      setFeedbackMessage(
        `Sessão agendada para ${created.studentFullName} em ${formatDateBR(created.sessionDate)}.`,
      )
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Não foi possível agendar a sessão.',
      )
    } finally {
      setCreating(false)
    }
  }

  async function handleAttendance(
    session: TrainingSessionItem,
    nextStatus: TrainingSessionStatus,
  ) {
    if (session.status === nextStatus) return
    setBusySessionId(session.id)
    setErrorMessage(null)
    setFeedbackMessage(null)

    try {
      const updated = await updateSessionAttendance(session.id, { status: nextStatus })
      setSessions((prev) => prev.map((s) => (s.id === session.id ? updated : s)))
      setFeedbackMessage(
        `${updated.studentFullName}: status marcado como ${TRAINING_SESSION_STATUS_LABELS[updated.status]}.`,
      )
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Erro ao atualizar presença.',
      )
    } finally {
      setBusySessionId(null)
    }
  }

  async function handleDelete(session: TrainingSessionItem) {
    setBusySessionId(session.id)
    setErrorMessage(null)
    setFeedbackMessage(null)

    try {
      await deleteTrainingSession(session.id)
      setSessions((prev) => prev.filter((s) => s.id !== session.id))
      setConfirmDeleteId(null)
      setFeedbackMessage(`Sessão de ${session.studentFullName} excluída.`)
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Não foi possível excluir a sessão.',
      )
    } finally {
      setBusySessionId(null)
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
                {currentUser?.name || (isInstructor ? 'Painel do Instrutor' : 'Painel do Personal')}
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
              Agenda &amp; Presença
            </p>
            <h2 className="mt-1 font-serif text-2xl font-semibold text-black sm:text-3xl dark:text-mk-ivory">
              Agenda de Sessões
            </h2>
          </div>

          {!isInstructor && (
            <button
              type="button"
              aria-expanded={showCreateForm}
              onClick={() => setShowCreateForm((prev) => !prev)}
              className="inline-flex h-10 items-center justify-center gap-1.5 rounded-[4px] bg-mk-gold px-4 text-xs font-bold uppercase tracking-[0.14em] text-black transition hover:bg-mk-gold-hover"
            >
              {showCreateForm ? <X className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
              <span>{showCreateForm ? 'Fechar formulário' : 'Nova sessão'}</span>
            </button>
          )}
        </div>

        {studentFilterId && (
          <div className="flex items-center justify-between rounded-[4px] border border-mk-gold/40 bg-[#FFFDF5] px-4 py-2.5 text-xs dark:border-mk-gold/30 dark:bg-mk-surface">
            <span>Filtrando sessões de um aluno específico.</span>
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

        {!isInstructor && showCreateForm && (
          <section className="rounded-[6px] border border-mk-gold/40 bg-white p-5 dark:border-mk-gold/30 dark:bg-mk-surface">
            <h3 className="mb-4 flex items-center gap-2 text-sm font-bold uppercase tracking-[0.14em] text-black dark:text-mk-ivory">
              <Calendar className="h-4 w-4 text-mk-gold-text dark:text-mk-gold" />
              Agendar sessão
            </h3>

            <form onSubmit={handleCreateSession} className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5 sm:col-span-2">
                <label
                  htmlFor="schedule-student"
                  className="block text-[11px] font-bold uppercase tracking-[0.12em] text-mk-stone dark:text-mk-stone-dark"
                >
                  Aluno
                </label>
                <select
                  id="schedule-student"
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
                  htmlFor="schedule-date"
                  className="block text-[11px] font-bold uppercase tracking-[0.12em] text-mk-stone dark:text-mk-stone-dark"
                >
                  Data da sessão
                </label>
                <input
                  id="schedule-date"
                  type="date"
                  required
                  value={sessionDate}
                  onChange={(e) => setSessionDate(e.target.value)}
                  className="w-full rounded-[4px] border border-mk-hairline bg-white px-3 py-2 text-sm text-black focus:border-mk-gold focus:outline-none dark:border-white/15 dark:bg-mk-elevated dark:text-mk-ivory"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label
                    htmlFor="schedule-start"
                    className="block text-[11px] font-bold uppercase tracking-[0.12em] text-mk-stone dark:text-mk-stone-dark"
                  >
                    Início
                  </label>
                  <input
                    id="schedule-start"
                    type="time"
                    required
                    value={startTime}
                    onChange={(e) => setStartTime(e.target.value)}
                    className="w-full rounded-[4px] border border-mk-hairline bg-white px-3 py-2 text-sm text-black focus:border-mk-gold focus:outline-none dark:border-white/15 dark:bg-mk-elevated dark:text-mk-ivory"
                  />
                </div>
                <div className="space-y-1.5">
                  <label
                    htmlFor="schedule-end"
                    className="block text-[11px] font-bold uppercase tracking-[0.12em] text-mk-stone dark:text-mk-stone-dark"
                  >
                    Término
                  </label>
                  <input
                    id="schedule-end"
                    type="time"
                    required
                    value={endTime}
                    onChange={(e) => setEndTime(e.target.value)}
                    className="w-full rounded-[4px] border border-mk-hairline bg-white px-3 py-2 text-sm text-black focus:border-mk-gold focus:outline-none dark:border-white/15 dark:bg-mk-elevated dark:text-mk-ivory"
                  />
                </div>
              </div>

              <div className="space-y-1.5 sm:col-span-2">
                <label
                  htmlFor="schedule-notes"
                  className="block text-[11px] font-bold uppercase tracking-[0.12em] text-mk-stone dark:text-mk-stone-dark"
                >
                  Observações (opcional)
                </label>
                <input
                  id="schedule-notes"
                  type="text"
                  maxLength={1000}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Ex.: Foco em membros inferiores / adaptação"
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
                  {creating ? 'Agendando...' : 'Confirmar agendamento'}
                </button>
              </div>
            </form>
          </section>
        )}

        <section className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-[4px] border border-mk-hairline bg-white p-3.5 dark:border-white/10 dark:bg-mk-surface">
            <span className="text-[10px] font-bold uppercase tracking-[0.16em] text-mk-stone dark:text-mk-stone-dark">
              Agendadas
            </span>
            <p className="mt-1 font-serif text-2xl font-semibold">{summary.scheduled}</p>
          </div>
          <div className="rounded-[4px] border border-mk-hairline bg-white p-3.5 dark:border-white/10 dark:bg-mk-surface">
            <span className="text-[10px] font-bold uppercase tracking-[0.16em] text-emerald-700 dark:text-emerald-300">
              Presenças
            </span>
            <p className="mt-1 font-serif text-2xl font-semibold">{summary.completed}</p>
          </div>
          <div className="rounded-[4px] border border-mk-hairline bg-white p-3.5 dark:border-white/10 dark:bg-mk-surface">
            <span className="text-[10px] font-bold uppercase tracking-[0.16em] text-rose-700 dark:text-rose-300">
              Faltas
            </span>
            <p className="mt-1 font-serif text-2xl font-semibold">{summary.missed}</p>
          </div>
          <div className="rounded-[4px] border border-mk-hairline bg-white p-3.5 dark:border-white/10 dark:bg-mk-surface">
            <span className="text-[10px] font-bold uppercase tracking-[0.16em] text-mk-gold-text dark:text-mk-gold">
              Frequência
            </span>
            <p className="mt-1 font-serif text-2xl font-semibold">{summary.rate.toFixed(0)}%</p>
          </div>
        </section>

        <div className="flex flex-col justify-between gap-3 rounded-[4px] border border-mk-hairline bg-white p-3.5 sm:flex-row sm:items-center dark:border-white/10 dark:bg-mk-surface">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setWeekOffset((w) => w - 1)}
              aria-label="Semana anterior"
              className="inline-flex h-8 w-8 items-center justify-center rounded-[4px] border border-mk-hairline text-black hover:border-black dark:border-white/15 dark:text-mk-ivory dark:hover:border-mk-gold"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setWeekOffset(0)}
              className="inline-flex h-8 items-center rounded-[4px] border border-mk-hairline px-3 text-[11px] font-bold uppercase tracking-wider text-black hover:border-black dark:border-white/15 dark:text-mk-ivory dark:hover:border-mk-gold"
            >
              Esta semana
            </button>
            <button
              type="button"
              onClick={() => setWeekOffset((w) => w + 1)}
              aria-label="Próxima semana"
              className="inline-flex h-8 w-8 items-center justify-center rounded-[4px] border border-mk-hairline text-black hover:border-black dark:border-white/15 dark:text-mk-ivory dark:hover:border-mk-gold"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
            <span className="ml-1 text-xs font-medium text-mk-stone dark:text-mk-stone-dark">
              {formatDateBR(weekBounds.from)} — {formatDateBR(weekBounds.to)}
            </span>
          </div>

          <div
            role="group"
            aria-label="Filtrar por status da sessão"
            className="flex flex-wrap gap-1.5"
          >
            {(['ALL', 'SCHEDULED', 'COMPLETED', 'MISSED', 'CANCELED'] as const).map((status) => (
              <button
                key={status}
                type="button"
                aria-pressed={statusFilter === status}
                onClick={() => setStatusFilter(status)}
                className={`rounded-[3px] px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider transition ${
                  statusFilter === status
                    ? 'bg-black text-white dark:bg-mk-gold dark:text-black'
                    : 'bg-mk-alabaster text-mk-stone hover:text-black dark:bg-mk-elevated dark:text-mk-stone-dark dark:hover:text-mk-ivory'
                }`}
              >
                {status === 'ALL' ? 'Todas' : TRAINING_SESSION_STATUS_LABELS[status]}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <div className="rounded-[4px] border border-mk-hairline bg-white p-6 text-sm text-mk-stone dark:border-white/10 dark:bg-mk-surface dark:text-mk-stone-dark">
            Carregando sessões da semana...
          </div>
        ) : groupedByDate.length === 0 ? (
          <div className="rounded-[4px] border border-mk-hairline bg-white p-6 text-center text-sm text-mk-stone dark:border-white/10 dark:bg-mk-surface dark:text-mk-stone-dark">
            Nenhuma sessão encontrada para este período.
          </div>
        ) : (
          <div className="space-y-4">
            {groupedByDate.map(([date, daySessions]) => (
              <section
                key={date}
                className="rounded-[6px] border border-mk-hairline bg-white p-4 dark:border-white/10 dark:bg-mk-surface"
              >
                <h3 className="mb-3 flex items-center gap-2 border-b border-mk-hairline pb-2 text-xs font-bold uppercase tracking-[0.16em] text-mk-gold-text dark:border-white/10 dark:text-mk-gold">
                  <Calendar className="h-3.5 w-3.5" />
                  {formatDateBR(date)}
                </h3>

                <div className="divide-y divide-mk-hairline dark:divide-white/10">
                  {daySessions.map((session) => {
                    const isBusy = busySessionId === session.id
                    return (
                      <div
                        key={session.id}
                        className="flex flex-col justify-between gap-3 py-3 first:pt-0 last:pb-0 sm:flex-row sm:items-center"
                      >
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="inline-flex items-center gap-1 text-xs font-bold text-black dark:text-mk-ivory">
                              <Clock className="h-3.5 w-3.5 text-mk-gold-text dark:text-mk-gold" />
                              {formatTimeShort(session.startTime)} – {formatTimeShort(session.endTime)}
                            </span>
                            <span
                              className={`rounded-[3px] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ${STATUS_BADGE_CLASSES[session.status]}`}
                            >
                              {TRAINING_SESSION_STATUS_LABELS[session.status]}
                            </span>
                          </div>

                          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                            <Link
                              to={`/alunos/${session.studentId}`}
                              className="font-serif text-base font-semibold text-black hover:text-mk-gold-text dark:text-mk-ivory dark:hover:text-mk-gold"
                            >
                              {session.studentFullName}
                            </Link>
                            {session.instructorName && (
                              <span className="text-xs text-mk-stone dark:text-mk-stone-dark">
                                Instrutor: {session.instructorName}
                              </span>
                            )}
                          </div>

                          {session.notes && (
                            <p className="text-xs text-mk-stone dark:text-mk-stone-dark">
                              {session.notes}
                            </p>
                          )}
                        </div>

                        <div className="flex flex-wrap items-center gap-1.5">
                          <button
                            type="button"
                            disabled={isBusy || session.status === 'COMPLETED'}
                            onClick={() => handleAttendance(session, 'COMPLETED')}
                            aria-label={`Marcar presença de ${session.studentFullName}`}
                            className="inline-flex h-8 items-center gap-1 rounded-[3px] border border-emerald-300 bg-emerald-50 px-2.5 text-[11px] font-bold uppercase tracking-wider text-emerald-800 hover:bg-emerald-100 disabled:opacity-40 dark:border-emerald-700/60 dark:bg-emerald-950/40 dark:text-emerald-300"
                          >
                            <UserCheck className="h-3.5 w-3.5" />
                            <span>Presente</span>
                          </button>

                          <button
                            type="button"
                            disabled={isBusy || session.status === 'MISSED'}
                            onClick={() => handleAttendance(session, 'MISSED')}
                            aria-label={`Marcar falta de ${session.studentFullName}`}
                            className="inline-flex h-8 items-center gap-1 rounded-[3px] border border-rose-300 bg-rose-50 px-2.5 text-[11px] font-bold uppercase tracking-wider text-rose-800 hover:bg-rose-100 disabled:opacity-40 dark:border-rose-700/60 dark:bg-rose-950/40 dark:text-rose-300"
                          >
                            <UserX className="h-3.5 w-3.5" />
                            <span>Falta</span>
                          </button>

                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() =>
                              handleAttendance(
                                session,
                                session.status === 'CANCELED' ? 'SCHEDULED' : 'CANCELED',
                              )
                            }
                            className="inline-flex h-8 items-center rounded-[3px] border border-mk-hairline bg-white px-2.5 text-[11px] font-semibold text-mk-stone hover:border-black hover:text-black disabled:opacity-40 dark:border-white/15 dark:bg-mk-elevated dark:text-mk-stone-dark dark:hover:text-mk-ivory"
                          >
                            {session.status === 'CANCELED' ? 'Reabrir' : 'Cancelar'}
                          </button>

                          {!isInstructor &&
                            (confirmDeleteId === session.id ? (
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => handleDelete(session)}
                                className="inline-flex h-8 items-center rounded-[3px] bg-rose-600 px-2.5 text-[11px] font-bold text-white hover:bg-rose-700"
                              >
                                Confirmar exclusão
                              </button>
                            ) : (
                              <button
                                type="button"
                                disabled={isBusy}
                                aria-label={`Excluir sessão de ${session.studentFullName}`}
                                onClick={() => setConfirmDeleteId(session.id)}
                                className="inline-flex h-8 w-8 items-center justify-center rounded-[3px] border border-rose-200 text-rose-700 hover:bg-rose-50 dark:border-rose-800/50 dark:text-rose-300 dark:hover:bg-rose-950/40"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            ))}
                        </div>
                      </div>
                    )
                  })}
                </div>
              </section>
            ))}
          </div>
        )}
      </main>
    </div>
  )
}
